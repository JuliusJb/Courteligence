'use server';

import prisma from '@/lib/prisma';

export interface AutomationRule {
  id: string;
  ruleType: 'auto_capacity_increase' | 'auto_price_increase' | 'auto_add_session' | 'auto_reduce_capacity';
  programName: string;
  trigger: {
    metric: string;
    operator: 'greater_than' | 'less_than' | 'equals';
    threshold: number;
  };
  action: {
    type: string;
    value: number;
    description: string;
  };
  enabled: boolean;
  executionHistory: Array<{
    executedAt: Date;
    status: 'success' | 'failed';
    result: string;
  }>;
}

export interface AutomationAction {
  actionId: string;
  ruleId: string;
  programName: string;
  actionType: string;
  previousValue: number;
  newValue: number;
  executedAt: Date;
  status: 'pending' | 'success' | 'failed';
  notes: string;
}

export async function evaluateAutomationRules(
  clubId: string,
  suggestedRules?: AutomationRule[]
): Promise<AutomationAction[]> {
  const rules = suggestedRules || (await suggestAutomationRules(clubId));
  const executionQueue: AutomationAction[] = [];

  for (const rule of rules.filter((r) => r.enabled)) {
    const bookings = await prisma.booking.findMany({
      where: {
        clubId,
        programName: rule.programName,
      },
    });

    if (bookings.length === 0) continue;

    let metricValue = 0;
    switch (rule.trigger.metric) {
      case 'fill_rate':
        const totalCapacity = bookings.reduce((sum, b) => sum + (b.capacity ?? 0), 0);
        const totalEnrolled = bookings.reduce((sum, b) => sum + (b.enrolled ?? 0), 0);
        metricValue = (totalEnrolled / totalCapacity) * 100;
        break;
      case 'waitlist_count':
        metricValue = bookings.filter((b) => b.status === 'waitlist').length;
        break;
      case 'no_show_rate':
        const completedCount = bookings.filter((b) => b.status === 'open').length;
        const noShowCount = bookings.filter((b) => b.status === 'cancelled').length;
        metricValue = completedCount > 0 ? (noShowCount / completedCount) * 100 : 0;
        break;
    }

    const threshold = rule.trigger.threshold;
    let shouldExecute = false;
    if (rule.trigger.operator === 'greater_than' && metricValue > threshold) shouldExecute = true;
    if (rule.trigger.operator === 'less_than' && metricValue < threshold) shouldExecute = true;
    if (rule.trigger.operator === 'equals' && metricValue === threshold) shouldExecute = true;

    if (shouldExecute) {
      const action = await executeAutomationAction(rule, bookings);
      executionQueue.push(action);
    }
  }

  return executionQueue;
}

export async function executeAutomationAction(
  rule: AutomationRule,
  bookings: any[]
): Promise<AutomationAction> {
  const actionId = `action_${Date.now()}`;
  let previousValue = 0;
  let newValue = 0;
  let notes = '';

  try {
    switch (rule.action.type) {
      case 'increase_price': {
        previousValue =
          bookings.reduce((sum, b) => sum + b.price, 0) / bookings.length || 50;
        newValue = previousValue * (1 + rule.action.value / 100);
        notes = `Price increased from $${previousValue.toFixed(2)} to $${newValue.toFixed(2)}`;

        await prisma.booking.updateMany({
          where: {
            clubId: bookings[0].clubId,
            programName: rule.programName,
            status: 'open',
          },
          data: {
            price: newValue,
          },
        });
        break;
      }

      case 'increase_capacity': {
        previousValue = bookings.reduce((sum, b) => sum + b.capacity, 0) / bookings.length || 12;
        newValue = previousValue * (1 + rule.action.value / 100);
        notes = `Capacity increased from ${Math.round(previousValue)} to ${Math.round(newValue)} players`;

        await prisma.booking.updateMany({
          where: {
            clubId: bookings[0].clubId,
            programName: rule.programName,
          },
          data: {
            capacity: Math.round(newValue),
          },
        });
        break;
      }

      case 'reduce_capacity': {
        previousValue = bookings.reduce((sum, b) => sum + b.capacity, 0) / bookings.length || 12;
        newValue = Math.max(3, previousValue * (1 - rule.action.value / 100));
        notes = `Capacity reduced from ${Math.round(previousValue)} to ${Math.round(newValue)} players`;

        await prisma.booking.updateMany({
          where: {
            clubId: bookings[0].clubId,
            programName: rule.programName,
          },
          data: {
            capacity: Math.round(newValue),
          },
        });
        break;
      }

      case 'add_session': {
        const firstBooking = bookings[0];
        const newStartAt = new Date(firstBooking.startAt);
        newStartAt.setDate(newStartAt.getDate() + rule.action.value);

        await prisma.booking.create({
          data: {
            clubId: firstBooking.clubId,
            programName: firstBooking.programName || 'Unnamed Program',
            bookingType: firstBooking.bookingType,
            startAt: newStartAt,
            endAt: firstBooking.endAt,
            capacity: firstBooking.capacity ?? 12,
            enrolled: 0,
            price: firstBooking.price,
            courtNumber: firstBooking.courtNumber || '',
            status: 'open',
          } as any,
        });

        previousValue = bookings.length;
        newValue = bookings.length + 1;
        notes = `New session added for ${newStartAt.toDateString()}`;
        break;
      }
    }

    return {
      actionId,
      ruleId: rule.id,
      programName: rule.programName,
      actionType: rule.action.type,
      previousValue,
      newValue,
      executedAt: new Date(),
      status: 'success',
      notes,
    };
  } catch (error) {
    return {
      actionId,
      ruleId: rule.id,
      programName: rule.programName,
      actionType: rule.action.type,
      previousValue,
      newValue,
      executedAt: new Date(),
      status: 'failed',
      notes: `Automation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

export async function suggestAutomationRules(clubId: string): Promise<AutomationRule[]> {
  const rules: AutomationRule[] = [];

  const allBookings = await prisma.booking.findMany({
    where: { clubId },
  });

  const programGroups = new Map<string, any[]>();
  for (const booking of allBookings) {
    const programName = booking.programName || 'Unnamed Program';
    if (!programGroups.has(programName)) {
      programGroups.set(programName, []);
    }
    programGroups.get(programName)!.push(booking);
  }

  for (const [programName, bookings] of programGroups) {
    const totalCapacity = bookings.reduce((sum, b) => sum + (b.capacity ?? 0), 0);
    const totalEnrolled = bookings.reduce((sum, b) => sum + (b.enrolled ?? 0), 0);
    const fillRate = (totalEnrolled / totalCapacity) * 100;
    const waitlistCount = bookings.filter((b) => b.status === 'waitlist').length;

    // Rule 1: Auto increase price if fill rate >90%
    if (fillRate > 90) {
      rules.push({
        id: `rule_price_${programName}`,
        ruleType: 'auto_price_increase',
        programName,
        trigger: {
          metric: 'fill_rate',
          operator: 'greater_than',
          threshold: 90,
        },
        action: {
          type: 'increase_price',
          value: 10,
          description: 'Increase price by 10%',
        },
        enabled: true,
        executionHistory: [],
      });
    }

    // Rule 2: Auto increase capacity if waitlist >5
    if (waitlistCount > 5) {
      rules.push({
        id: `rule_capacity_${programName}`,
        ruleType: 'auto_capacity_increase',
        programName,
        trigger: {
          metric: 'waitlist_count',
          operator: 'greater_than',
          threshold: 5,
        },
        action: {
          type: 'increase_capacity',
          value: 25,
          description: 'Increase capacity by 25%',
        },
        enabled: true,
        executionHistory: [],
      });
    }

    // Rule 3: Auto reduce capacity if fill rate <40%
    if (fillRate < 40) {
      rules.push({
        id: `rule_reduce_${programName}`,
        ruleType: 'auto_reduce_capacity',
        programName,
        trigger: {
          metric: 'fill_rate',
          operator: 'less_than',
          threshold: 40,
        },
        action: {
          type: 'reduce_capacity',
          value: 20,
          description: 'Reduce capacity by 20% (merge classes)',
        },
        enabled: true,
        executionHistory: [],
      });
    }

    // Rule 4: Auto add session if fill rate >85% AND waitlist exists
    if (fillRate > 85 && waitlistCount > 0) {
      rules.push({
        id: `rule_add_session_${programName}`,
        ruleType: 'auto_add_session',
        programName,
        trigger: {
          metric: 'fill_rate',
          operator: 'greater_than',
          threshold: 85,
        },
        action: {
          type: 'add_session',
          value: 7,
          description: 'Add new session in 7 days',
        },
        enabled: true,
        executionHistory: [],
      });
    }
  }

  return rules;
}

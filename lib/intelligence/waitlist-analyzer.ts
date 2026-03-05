'use server';

import prisma from '@/lib/prisma';

export interface WaitlistInsight {
  programId: string;
  programName: string;
  bookingType: string;
  waitlistCount: number;
  capacityAvailable: number;
  currentEnrolled: number;
  totalCapacity: number;
  fillRate: number;
  highDemandScore: number;
  revenueOpportunity: number;
  playerEmails: string[];
  recommendations: Recommendation[];
  urgencyLevel: 'low' | 'medium' | 'high' | 'critical';
}

export interface Recommendation {
  id: string;
  type: 'price_optimization' | 'schedule_expansion' | 'alternative_offering' | 'vip_conversion' | 'incentive_program';
  title: string;
  description: string;
  estimatedRevenueImpact: number;
  implementationDifficulty: 'easy' | 'medium' | 'hard';
  timelineWeeks: number;
  actionSteps: string[];
}

export interface PlayerWaitlistBehavior {
  playerId: string;
  playerEmail: string;
  playerName: string;
  totalWaitlistInstances: number;
  averageWaitTime: number;
  conversionRate: number;
  spendPerBooking: number;
  lifetimeValue: number;
  preferredBookingTypes: string[];
  priceElasticity: 'high' | 'medium' | 'low';
  segmentTag: string;
  recommendedActions: string[];
}

export interface ProgramDemandPattern {
  programName: string;
  demandTrend: 'increasing' | 'stable' | 'decreasing';
  seasonalityScore: number;
  peakDays: string[];
  peakTimes: string[];
  competitiveIntensity: number;
  optimalPrice: number;
  optimalCapacity: number;
  recommendedSchedules: Schedule[];
}

export interface Schedule {
  dayOfWeek: string;
  time: string;
  estimatedDemand: number;
  estimatedRevenue: number;
  rationale: string;
}

export async function analyzeWaitlist(clubId: string): Promise<WaitlistInsight[]> {
  const waitlistedBookings = await prisma.booking.findMany({
    where: {
      clubId,
      status: 'waitlist',
    },
    include: {
      player: true,
    },
  });

  const programWaitlists = new Map<string, any[]>();

  for (const booking of waitlistedBookings) {
    const key = `${booking.programName}-${booking.bookingType}`;
    if (!programWaitlists.has(key)) {
      programWaitlists.set(key, []);
    }
    programWaitlists.get(key)!.push(booking);
  }

  const insights: WaitlistInsight[] = [];

  for (const [programKey, bookings] of programWaitlists) {
    const [programName, bookingTypeStr] = programKey.split('-');

    const allProgramBookings = await prisma.booking.findMany({
      where: {
        clubId,
        programName,
        bookingType: bookingTypeStr as any,
      },
      include: { player: true },
    });

    const currentEnrolled = allProgramBookings.filter(
      (b) => b.status === 'completed' || b.status === 'open'
    ).length;
    const totalCapacity = allProgramBookings[0]?.capacity || 20;
    const waitlistCount = bookings.length;
    const fillRate = (currentEnrolled / totalCapacity) * 100;

    const highDemandScore = Math.min(100, (waitlistCount / totalCapacity) * 150);

    const avgPrice =
      allProgramBookings.reduce((sum, b) => sum + b.price, 0) / allProgramBookings.length || 50;
    const revenueOpportunity = waitlistCount * avgPrice;

    let urgencyLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';
    if (highDemandScore > 80) urgencyLevel = 'critical';
    else if (highDemandScore > 60) urgencyLevel = 'high';
    else if (highDemandScore > 40) urgencyLevel = 'medium';

    const recommendations = generateRecommendations(
      programName,
      bookingTypeStr,
      highDemandScore,
      waitlistCount,
      totalCapacity,
      avgPrice,
      fillRate
    );

    insights.push({
      programId: `${clubId}-${programName}`,
      programName,
      bookingType: bookingTypeStr as any,
      waitlistCount,
      capacityAvailable: totalCapacity - currentEnrolled,
      currentEnrolled,
      totalCapacity,
      fillRate,
      highDemandScore,
      revenueOpportunity,
      playerEmails: bookings.map((b) => b.player?.email || '').filter(Boolean),
      recommendations,
      urgencyLevel,
    });
  }

  insights.sort((a, b) => b.revenueOpportunity - a.revenueOpportunity);
  return insights;
}

function generateRecommendations(
  programName: string,
  bookingType: string,
  demandScore: number,
  waitlistCount: number,
  totalCapacity: number,
  avgPrice: number,
  fillRate: number
): Recommendation[] {
  const recommendations: Recommendation[] = [];

  if (demandScore > 70 && fillRate > 80) {
    const priceIncrease = avgPrice * 0.15;
    recommendations.push({
      id: 'price_optimization',
      type: 'price_optimization',
      title: `Increase ${programName} Price by 15%`,
      description: `High demand (${demandScore.toFixed(0)}/100) suggests price inelasticity. Increase from $${avgPrice.toFixed(2)} to $${(avgPrice + priceIncrease).toFixed(2)}.`,
      estimatedRevenueImpact: waitlistCount * priceIncrease,
      implementationDifficulty: 'easy',
      timelineWeeks: 1,
      actionSteps: [
        `Announce new pricing effective in 14 days`,
        `Grandfather current waitlist players at old price`,
        `Monitor enrollment impact for 4 weeks`,
        `Adjust if enrollment drops >20%`,
      ],
    });
  }

  if (waitlistCount > totalCapacity * 0.3) {
    const newRevenue = waitlistCount * avgPrice;
    recommendations.push({
      id: 'schedule_expansion',
      type: 'schedule_expansion',
      title: `Add New ${programName} Session`,
      description: `${waitlistCount} players waiting. Adding one class generates estimated $${newRevenue.toFixed(2)}/period.`,
      estimatedRevenueImpact: newRevenue,
      implementationDifficulty: 'medium',
      timelineWeeks: 2,
      actionSteps: [
        `Identify optimal day/time from waitlist preferences`,
        `Secure court and coach availability`,
        `Announce new session with early-bird discount`,
        `Monitor attendance and retention`,
      ],
    });
  }

  if (demandScore > 60) {
    const premiumPrice = avgPrice * 1.25;
    const premiumEnrollments = Math.ceil(waitlistCount * 0.3);
    recommendations.push({
      id: 'vip_conversion',
      type: 'vip_conversion',
      title: `Launch Premium ${programName} Tier`,
      description: `Create premium offering with smaller class, extra coaching. Est. ${premiumEnrollments} conversions at $${premiumPrice.toFixed(2)}.`,
      estimatedRevenueImpact: premiumEnrollments * (premiumPrice - avgPrice),
      implementationDifficulty: 'medium',
      timelineWeeks: 3,
      actionSteps: [
        `Segment waitlist by lifetime value (top 30%)`,
        `Design premium: cap 8 vs 12, +30min`,
        `Send personalized pitch to high-LTV players`,
        `Offer 2-week free trial`,
      ],
    });
  }

  if (demandScore > 50) {
    const referralReward = avgPrice * 0.1;
    recommendations.push({
      id: 'incentive_program',
      type: 'incentive_program',
      title: `Referral Program for ${programName}`,
      description: `Offer $${referralReward.toFixed(2)} credit per referral to acquire new players.`,
      estimatedRevenueImpact: waitlistCount * 0.4 * avgPrice * 0.5,
      implementationDifficulty: 'easy',
      timelineWeeks: 1,
      actionSteps: [
        `Email waitlist with referral link`,
        `Offer $${referralReward.toFixed(2)} credit per signup`,
        `Cap at 2 referrals per player/month`,
        `Track referral source`,
      ],
    });
  }

  if (bookingType === 'league' && waitlistCount > 5) {
    recommendations.push({
      id: 'alternative_offering',
      type: 'alternative_offering',
      title: `Create Drop-In "${programName}" Sessions`,
      description: `Convert waitlist to drop-in players. Lower commitment, higher per-session price.`,
      estimatedRevenueImpact: waitlistCount * 0.6 * (avgPrice * 1.2),
      implementationDifficulty: 'medium',
      timelineWeeks: 2,
      actionSteps: [
        `Design drop-in: $${(avgPrice * 1.2).toFixed(2)}/session`,
        `Announce as "league overflow"`,
        `Start 2x/week, scale based on demand`,
        `Offer league sign-up incentive after 4 sessions`,
      ],
    });
  }

  return recommendations.sort((a, b) => b.estimatedRevenueImpact - a.estimatedRevenueImpact);
}

export async function analyzePlayerWaitlistBehavior(
  clubId: string,
  playerId: string
): Promise<PlayerWaitlistBehavior> {
  const player = await prisma.player.findUnique({
    where: { id: playerId },
    include: {
      bookings: true,
    },
  });

  if (!player) {
    throw new Error(`Player ${playerId} not found`);
  }

  const waitlistBookings = player.bookings.filter((b) => b.status === 'waitlist');
  const completedBookings = player.bookings.filter((b) => b.status === 'completed');
  const totalBookings = player.bookings.length;

  const conversionRate =
    totalBookings > 0
      ? (completedBookings.length / (waitlistBookings.length + completedBookings.length)) * 100
      : 0;

  const spendPerBooking = totalBookings > 0 ? player.bookings.reduce((sum, b) => sum + b.price, 0) / totalBookings : 0;

  const lifetimeValue = player.bookings.reduce((sum, b) => sum + b.price, 0);

  const bookingTypeFreq = new Map<string, number>();
  for (const booking of player.bookings) {
    bookingTypeFreq.set(booking.bookingType, (bookingTypeFreq.get(booking.bookingType) || 0) + 1);
  }
  const preferredBookingTypes = Array.from(bookingTypeFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map((e) => e[0]);

  let priceElasticity: 'high' | 'medium' | 'low' = 'medium';
  if (conversionRate < 30) priceElasticity = 'high';
  if (spendPerBooking > 100 && conversionRate > 70) priceElasticity = 'low';

  let segmentTag = 'casual';
  if (lifetimeValue > 500 && conversionRate > 70) segmentTag = 'committed';
  else if (lifetimeValue > 200 && conversionRate > 50) segmentTag = 'engaged';
  else if (conversionRate < 40) segmentTag = 'price_sensitive';

  const avgWaitTime = waitlistBookings.length > 0 ? (waitlistBookings.length * 7) / waitlistBookings.length : 0;

  const recommendedActions = generatePlayerActions(segmentTag, priceElasticity, conversionRate, lifetimeValue);

  return {
    playerId,
    playerEmail: player.email || '',
    playerName: `${player.firstName} ${player.lastName}`,
    totalWaitlistInstances: waitlistBookings.length,
    averageWaitTime: avgWaitTime,
    conversionRate,
    spendPerBooking,
    lifetimeValue,
    preferredBookingTypes,
    priceElasticity,
    segmentTag,
    recommendedActions,
  };
}

function generatePlayerActions(
  segment: string,
  priceElasticity: string,
  conversionRate: number,
  ltv: number
): string[] {
  const actions: string[] = [];

  if (segment === 'committed') {
    actions.push('Offer priority booking for preferred programs');
    actions.push('Invite to VIP membership tier (+$20-30/mo)');
    actions.push('Send exclusive early-access to new programs');
  } else if (segment === 'engaged') {
    actions.push('Send monthly newsletter with highlights');
    actions.push('Offer bring-a-friend discount ($10 off)');
    actions.push('Create waitlist alert notifications');
  } else if (segment === 'price_sensitive') {
    actions.push('Offer bundle: 4 classes at 15% off');
    actions.push('Send limited-time discount codes ($5 off)');
    actions.push('Highlight affordable drop-in options');
  } else {
    actions.push('Survey to understand barriers');
    actions.push('Offer personalized recommendations');
  }

  if (conversionRate < 40) {
    actions.push('Create fast-track from waitlist → booking');
  }

  return actions;
}

export async function analyzeProgramDemandPattern(
  clubId: string,
  programName: string
): Promise<ProgramDemandPattern> {
  const bookings = await prisma.booking.findMany({
    where: {
      clubId,
      programName,
    },
  });

  if (bookings.length === 0) {
    throw new Error(`No bookings found for program: ${programName}`);
  }

  const now = Date.now();
  const last30Days = bookings.filter((b) => {
    const daysDiff = (now - b.startAt.getTime()) / (1000 * 60 * 60 * 24);
    return daysDiff < 30;
  }).length;

  const prev30Days = bookings.filter((b) => {
    const daysDiff = (now - b.startAt.getTime()) / (1000 * 60 * 60 * 24);
    return daysDiff >= 30 && daysDiff < 60;
  }).length;

  let demandTrend: 'increasing' | 'stable' | 'decreasing' = 'stable';
  if (last30Days > prev30Days * 1.15) demandTrend = 'increasing';
  if (last30Days < prev30Days * 0.85) demandTrend = 'decreasing';

  const dayPatterns = new Map<string, number>();
  const timePatterns = new Map<string, number>();
  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  for (const booking of bookings) {
    const dayOfWeek = daysOfWeek[booking.startAt.getDay()];
    dayPatterns.set(dayOfWeek, (dayPatterns.get(dayOfWeek) || 0) + 1);

    const hour = booking.startAt.getHours();
    const timeSlot = `${hour}:00-${hour + 1}:00`;
    timePatterns.set(timeSlot, (timePatterns.get(timeSlot) || 0) + 1);
  }

  const peakDays = Array.from(dayPatterns.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map((e) => e[0]);

  const peakTimes = Array.from(timePatterns.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map((e) => e[0]);

  const monthlyEnrollments: number[] = [];
  for (let i = 0; i < 12; i++) {
    const monthBookings = bookings.filter((b) => {
      const monthsDiff = Math.floor((now - b.startAt.getTime()) / (1000 * 60 * 60 * 24 * 30));
      return monthsDiff === i;
    }).length;
    monthlyEnrollments.push(monthBookings);
  }

  const avgMonthly = monthlyEnrollments.reduce((a, b) => a + b, 0) / monthlyEnrollments.length;
  const variance = monthlyEnrollments.reduce((sum, val) => sum + Math.pow(val - avgMonthly, 2), 0) / monthlyEnrollments.length;
  const stdDev = Math.sqrt(variance);
  const seasonalityScore = Math.min(100, (stdDev / avgMonthly) * 100);

  const avgPrice = bookings.reduce((sum, b) => sum + b.price, 0) / bookings.length;
  const avgFillRate = bookings.reduce((sum, b) => ((b.enrolled ?? 0) / (b.capacity ?? 1)) * 100, 0) / bookings.length;
  let optimalPrice = avgPrice;
  if (avgFillRate > 85) optimalPrice = avgPrice * 1.15;
  if (avgFillRate < 50) optimalPrice = avgPrice * 0.9;

  const competitiveIntensity = Math.min(100, avgFillRate * 1.2);

  const avgCapacity = bookings.reduce((sum, b) => sum + (b.capacity ?? 12), 0) / bookings.length;
  let optimalCapacity = avgCapacity;
  if (avgFillRate > 90) optimalCapacity = avgCapacity * 1.2;
  if (avgFillRate < 60) optimalCapacity = avgCapacity * 0.8;

  const recommendedSchedules = generateOptimalSchedules(
    peakDays,
    peakTimes,
    optimalCapacity,
    optimalPrice,
    avgFillRate
  );

  return {
    programName,
    demandTrend,
    seasonalityScore,
    peakDays,
    peakTimes,
    competitiveIntensity,
    optimalPrice: Math.round(optimalPrice * 100) / 100,
    optimalCapacity: Math.round(optimalCapacity),
    recommendedSchedules,
  };
}

function generateOptimalSchedules(
  peakDays: string[],
  peakTimes: string[],
  optimalCapacity: number,
  optimalPrice: number,
  fillRate: number
): Schedule[] {
  const schedules: Schedule[] = [];

  if (peakDays.length > 0 && peakTimes.length > 0) {
    const estimatedDemand = Math.ceil(optimalCapacity * (fillRate / 100));
    schedules.push({
      dayOfWeek: peakDays[0],
      time: peakTimes[0],
      estimatedDemand,
      estimatedRevenue: estimatedDemand * optimalPrice,
      rationale: 'Primary session: highest demand day/time',
    });
  }

  if (peakDays.length > 1) {
    const estimatedDemand = Math.ceil(optimalCapacity * (fillRate / 100) * 0.8);
    schedules.push({
      dayOfWeek: peakDays[1],
      time: peakTimes[0],
      estimatedDemand,
      estimatedRevenue: estimatedDemand * optimalPrice,
      rationale: 'Secondary session: second peak day',
    });
  }

  const offPeakDays = ['Monday', 'Wednesday', 'Friday'].filter((d) => !peakDays.includes(d));
  if (offPeakDays.length > 0) {
    const estimatedDemand = Math.ceil(optimalCapacity * 0.6);
    schedules.push({
      dayOfWeek: offPeakDays[0],
      time: '10:00-11:00',
      estimatedDemand,
      estimatedRevenue: estimatedDemand * (optimalPrice * 0.9),
      rationale: 'Overflow: alternative time for off-peak demand',
    });
  }

  return schedules;
}

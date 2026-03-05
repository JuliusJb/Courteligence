export interface EmailRoutingRule {
  clubId: string;
  senderContains?: string;
  subjectContains?: string;
}

export interface EmailAttachment {
  fileName: string;
  mimeType: string;
  content: string;
}

export interface EmailFetchResult {
  messagesScanned: number;
  attachmentsExtracted: number;
  routedClubIds: string[];
}

export async function pollMailboxForCsvAttachments(
  mailbox: string,
  routingRules: EmailRoutingRule[]
): Promise<EmailFetchResult> {
  void mailbox;
  void routingRules;

  return {
    messagesScanned: 0,
    attachmentsExtracted: 0,
    routedClubIds: [],
  };
}

export const emailIngestionFrameworkInfo = {
  status: 'ready',
  message:
    'Email ingestion framework is scaffolded. IMAP polling and attachment parsing can be wired by provider without API contract changes.',
};

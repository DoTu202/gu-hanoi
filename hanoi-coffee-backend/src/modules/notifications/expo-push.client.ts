import { Injectable, Logger } from '@nestjs/common';

export interface ExpoPushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  sound?: 'default';
  channelId?: string;
}

interface ExpoPushTicket {
  status: 'ok' | 'error';
  message?: string;
  details?: { error?: string };
}

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const MAX_MESSAGES_PER_REQUEST = 100; // Expo rejects larger batches.

// Thin client for the Expo push API (https://docs.expo.dev/push-notifications/sending-notifications/).
// Set EXPO_PUSH_DISABLED=true to skip network calls (tests, local dev offline).
@Injectable()
export class ExpoPushClient {
  private readonly logger = new Logger(ExpoPushClient.name);

  // Returns tokens Expo reported as DeviceNotRegistered, so callers can delete them.
  async send(messages: ExpoPushMessage[]): Promise<string[]> {
    if (messages.length === 0 || process.env.EXPO_PUSH_DISABLED === 'true') {
      return [];
    }

    const deadTokens: string[] = [];
    for (let i = 0; i < messages.length; i += MAX_MESSAGES_PER_REQUEST) {
      const batch = messages.slice(i, i + MAX_MESSAGES_PER_REQUEST);
      const tickets = await this.sendBatch(batch);
      tickets.forEach((ticket, idx) => {
        if (ticket.status === 'error') {
          if (ticket.details?.error === 'DeviceNotRegistered') {
            deadTokens.push(batch[idx].to);
          } else {
            this.logger.warn(`Expo push lỗi: ${ticket.message ?? 'unknown'}`);
          }
        }
      });
    }
    return deadTokens;
  }

  private async sendBatch(batch: ExpoPushMessage[]): Promise<ExpoPushTicket[]> {
    const accessToken = process.env.EXPO_ACCESS_TOKEN;
    try {
      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          ...(accessToken && { authorization: `Bearer ${accessToken}` }),
        },
        body: JSON.stringify(batch),
        signal: AbortSignal.timeout(5000),
      });
      const payload = (await response.json()) as { data?: ExpoPushTicket[] };
      if (!response.ok || !Array.isArray(payload.data)) {
        this.logger.warn(
          `Expo push request thất bại (HTTP ${response.status})`,
        );
        return [];
      }
      return payload.data;
    } catch (err) {
      this.logger.warn(`Không gửi được Expo push: ${String(err)}`);
      return [];
    }
  }
}

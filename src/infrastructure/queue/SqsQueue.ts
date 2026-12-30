import { DeleteMessageCommand, ReceiveMessageCommand, SendMessageCommand, type SQSClient } from '@aws-sdk/client-sqs';

/** The longest that SQS allows. */
const WAIT_SECONDS = 20;

export class SqsQueue {
  constructor(
    private readonly client: SQSClient,
    private readonly url: string
  ) {}

  /** Waits for messages. One whose handler fails comes again, and after a few times goes to the dead-letter queue. */
  async receive(handle: (body: string) => Promise<void>, abortSignal: AbortSignal) {
    const { Messages = [] } = await this.client.send(
      new ReceiveMessageCommand({ MaxNumberOfMessages: 10, QueueUrl: this.url, WaitTimeSeconds: WAIT_SECONDS }),
      { abortSignal }
    );
    for (const { Body, ReceiptHandle } of Messages) {
      try {
        await handle(Body!);
        await this.client.send(new DeleteMessageCommand({ QueueUrl: this.url, ReceiptHandle }));
      } catch (error) {
        console.error('Message failed', error);
      }
    }
  }

  async send(body: string) {
    await this.client.send(new SendMessageCommand({ MessageBody: body, QueueUrl: this.url }));
  }
}

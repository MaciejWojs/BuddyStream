import { DeleteMessageCommand, ReceiveMessageCommand, SendMessageCommand, type SQSClient } from '@aws-sdk/client-sqs';

/** The longest that SQS allows. */
const WAIT_SECONDS = 20;

export class SqsQueue {
  constructor(
    private readonly client: SQSClient,
    private readonly url: string
  ) {}

  /** A message that is not deleted comes again, and after a few times goes to the dead-letter queue. */
  async delete(receipt: string) {
    await this.client.send(new DeleteMessageCommand({ QueueUrl: this.url, ReceiptHandle: receipt }));
  }

  /** Waits for one message. There may be none. */
  async receive(abortSignal: AbortSignal) {
    const { Messages = [] } = await this.client.send(
      new ReceiveMessageCommand({ MaxNumberOfMessages: 1, QueueUrl: this.url, WaitTimeSeconds: WAIT_SECONDS }),
      { abortSignal }
    );
    return Messages.map(({ Body, ReceiptHandle }) => ({ body: Body!, receipt: ReceiptHandle! }))[0];
  }

  async send(body: string) {
    await this.client.send(new SendMessageCommand({ MessageBody: body, QueueUrl: this.url }));
  }
}

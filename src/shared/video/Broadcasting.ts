import { type ILiveVideo } from './ILiveVideo';
import { type StreamKeyCipher } from './StreamKeyCipher';

export type Broadcasting = {
  keys: StreamKeyCipher;
  video: ILiveVideo;
};

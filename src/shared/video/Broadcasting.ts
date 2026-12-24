import { type ILiveVideo } from './ILiveVideo';
import { type IRecordings } from './IRecordings';
import { type StreamKeyCipher } from './StreamKeyCipher';

export type Broadcasting = {
  keys: StreamKeyCipher;
  /** Missing when IVS does not record. */
  recordings?: IRecordings;
  video: ILiveVideo;
};

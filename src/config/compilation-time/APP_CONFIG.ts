import { version } from '../../../package.json';
import { defineConfig } from './defineConfig';

const appVersion = version.startsWith('v') ? version : `v${version}`;

export const APP_CONFIG = defineConfig({
  core: {
    appName: 'buddy-stream-backend',
    appVersion: appVersion,
    appDescription: 'Buddy Stream Backend for video streaming platform'
  },
  http: {
    basePath: '/api/v1',
    idempotency: {
      /** After that a request whose instance has died can be sent again. */
      processing_seconds: 60,
      response_seconds: 24 * 60 * 60,
      /** The client of Valkey waits for the connection without an end. */
      store_timeout_ms: 1_000
    },
    accessTokenCookie: {
      scheme: 'AccessTokenCookie',
      name: 'accessToken',
      description: 'JWT access token sent as an HttpOnly cookie'
    },
    refreshTokenCookie: {
      scheme: 'RefreshTokenCookie',
      name: 'refreshToken',
      description: 'Refresh token for refreshing the access token'
    },
    sse: {
      /** Below the 30 s after which Bun closes an idle connection, and the 60 s of a load balancer. */
      heartbeat_ms: 15_000
    }
  },
  system: {
    health_timeout_ms: 2_000,
    ivs_timeout_ms: 3_000,
    /** Below the 30 s after which Kubernetes kills the container. */
    shutdown_timeout_ms: 10_000
  },
  security: {
    hash_algorithm: 'argon2id',
    jwt_algorithm: 'HS256',
    access_token_expires_in_minutes: 15,
    refresh_token_expires_in_days: 7,
    refresh_token_secret_length: 64
  },
  database: {
    limits: {
      roles: {
        max_name_length: 50,
        max_code_length: 50,
        max_description_length: 255
      },
      permissions: {
        max_code_length: 50,
        max_description_length: 255
      },
      users: {
        max_username_length: 100,
        max_email_length: 100
      },
      alerts: {
        /** With the longest name it still fits a small source in OBS, such as 400 by 300. */
        max_message_length: 100
      },
      channels: {
        max_ivs_binding_length: 255
      },
      streams: {
        max_title_length: 255,
        max_description_length: 255,
        max_external_ref_length: 255
      },
      shared: {
        max_hash_length: 255,
        max_assets_key_length: 100
      },
      max_message_body_length: 500,
      max_token_hash_length: 255
    }
  },

  domain: {
    force_uuid_v7: true,
    limits: {
      alerts: {
        default_volume_percent: 100,
        /** Somebody could follow and unfollow all the time to be seen on the stream. */
        follow_again_seconds: 24 * 60 * 60,
        max_image_bytes: 2 * 1024 * 1024,
        /** Fits the longest sound as WAV with 48 kHz, stereo and 32 bits. */
        max_sound_bytes: 12 * 1024 * 1024,
        max_sound_seconds: 30,
        max_volume_percent: 500,
        /** An alert that waits longer is dropped. */
        queued_seconds: 120,
        /** After an error status. After a lost connection the browser tries again by itself. */
        reconnect_ms: 10_000,
        shown_seconds: 6,
        /** At most one alert about a follower, and one about a ban, for each streamer. The others are dropped. */
        throttle_seconds: 30
      },
      images: {
        max_bytes: 10 * 1024 * 1024,
        /** Decoding takes up to 4 bytes of memory for each pixel, however small the file is. */
        max_pixels: 50_000_000,
        /** After the queue with the results could not be read. */
        retry_ms: 5_000,
        /** In pixels, from the smallest. The frontend has the same list in `app/utils/images.ts`. */
        widths: { alerts: [256, 1024], avatars: [64, 256, 512], thumbnails: [320, 640, 1280] }
      },
      notifications: {
        max_listed: 50,
        stored_seconds: 30 * 24 * 60 * 60
      },
      recordings: {
        /** They are ready about 95 s after the signal is lost. */
        first_search_ms: 60_000,
        /** Then it is not coming, for example because the channel is older than the recordings. */
        last_search_ms: 30 * 60_000,
        /** How many of the newest ones a page shows. */
        max_listed: 50,
        /**
         * IVS starts to record about 2 s before the start of the broadcast that it reports. The next broadcast of the
         * same channel starts at least `streams.reconnect_ms` later, because only then the previous one has ended.
         */
        max_start_difference_ms: 15_000
      },
      search: {
        max_channels: 20
      },
      statistics: {
        history_minutes: 60,
        months: 12,
        /** An instance that has not reported for this long is gone, or has no viewers left. */
        report_fresh_ms: 15_000,
        report_interval_ms: 5_000,
        /** Counted from the last report. */
        report_stored_seconds: 24 * 60 * 60,
        top_chatters: 5,
        watch_interval_ms: 5_000
      },
      streams: {
        /** IVS charges for the video also when nobody can watch it. */
        max_private_seconds: 30 * 60,
        /** OBS may lose the connection for a moment and come back. */
        reconnect_ms: 30_000,
        sync_interval_ms: 5_000
      },
      users: {
        min_username_length: 3,
        max_username_length: 30,
        min_password_length: 14,
        max_password_length: 64,
        min_password_strength: 3
      },
      roles: {
        min_name_length: 4,
        min_code_length: 6
      },
      permissions: {
        min_code_length: 6
      },
      refresh_tokens: {
        min_secret_length: 32,
        max_secret_length: 128
      },
      auth: {
        extends_per_second: 5
      },
      chat: {
        /** How long an answer can stay in the cache if a write to it fails. */
        cached_block_seconds: 60,
        history_size: 50,
        max_block_seconds: 14 * 24 * 60 * 60,
        min_block_seconds: 10,
        per_second: {
          edit: 3,
          join: 10,
          moderate: 10,
          react: 5,
          send: 5
        },
        /** Counted from the last reaction. */
        reactions_stored_seconds: 24 * 60 * 60,
        /** How long the page for OBS shows a message that is only a test. */
        test_message_seconds: 10
      }
    }
  }
});

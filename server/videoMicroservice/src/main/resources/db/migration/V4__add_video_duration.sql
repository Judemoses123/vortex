-- length of the video in seconds, set by the encoder (ffprobe)
ALTER TABLE videos ADD COLUMN video_duration BIGINT NULL;

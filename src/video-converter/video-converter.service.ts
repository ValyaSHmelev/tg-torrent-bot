import { Injectable, Logger } from '@nestjs/common';
import ffmpeg from 'fluent-ffmpeg';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class VideoConverterService {
    private readonly logger = new Logger(VideoConverterService.name)
    private ffmpegPath: string;

    constructor(private configService: ConfigService) {
        this.ffmpegPath = this.configService.getOrThrow<string>('FFMPEG_PATH');
        ffmpeg.setFfmpegPath(this.ffmpegPath);
    }

    convertMkvToMp4(
        inputPath: string, 
        outputPath: string,
        onComplete?: () => void,
        onError?: (err: Error) => void
    ): Promise<void> {
        return new Promise((resolve, reject) => {
            ffmpeg(inputPath)
                .output(outputPath)
                .videoCodec('libx264')
                .audioCodec('aac')
                .on('end', () => {
                    this.logger.log('Conversion completed');
                    onComplete?.();
                    resolve();
                })
                .on('error', (err) => {
                    this.logger.error('Conversion error:', err.message);
                    onError?.(err);
                    reject(err);
                })
                .run();
        });
    }

}

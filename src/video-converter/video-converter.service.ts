import { Injectable, Logger } from '@nestjs/common';
import ffmpeg from 'fluent-ffmpeg';
import { ConfigService } from '@nestjs/config';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class VideoConverterService {
    private readonly logger = new Logger(VideoConverterService.name)
    private ffmpegPath: string;
    private readonly outputPath: string = 'downloads/converted';
    private readonly preset: string;
    private readonly crf: number;

    constructor(private configService: ConfigService) {
        this.ffmpegPath = this.configService.getOrThrow<string>('FFMPEG_PATH');
        this.preset = this.configService.get<string>('FFMPEG_PRESET', 'veryfast');
        this.crf = this.configService.get<number>('FFMPEG_CRF', 23);

        ffmpeg.setFfmpegPath(this.ffmpegPath);

        // Создаем папку для конвертированных файлов
        if (!fs.existsSync(this.outputPath)) {
            fs.mkdirSync(this.outputPath, { recursive: true });
            this.logger.log(`Создана папка для конвертированных файлов: ${this.outputPath}`);
        }

        this.logger.log(`FFmpeg настройки: preset=${this.preset}, crf=${this.crf}`);
    }

    async convertToMp4(
        inputPath: string,
        onProgress?: (percent: number) => void
    ): Promise<string> {
        const fileName = path.basename(inputPath, path.extname(inputPath));
        const outputFilePath = path.join(this.outputPath, `${fileName}.mp4`);

        this.logger.log(`Начинаем конвертацию: ${inputPath} -> ${outputFilePath}`);

        // Сначала пробуем быстрое копирование без перекодирования
        try {
            this.logger.log('Попытка копирования потоков без перекодирования...');
            return await this.convertWithCopy(inputPath, outputFilePath, onProgress);
        } catch (error) {
            this.logger.warn(`Копирование не удалось: ${error.message}`);
            this.logger.log('Переключаемся на перекодирование...');
            
            // Удаляем частично созданный файл если он есть
            if (fs.existsSync(outputFilePath)) {
                fs.unlinkSync(outputFilePath);
            }
            
            // Перекодируем с оптимизацией
            return await this.convertWithReencode(inputPath, outputFilePath, onProgress);
        }
    }

    /**
     * Быстрое копирование потоков без перекодирования (в 10-100 раз быстрее)
     */
    private convertWithCopy(
        inputPath: string,
        outputFilePath: string,
        onProgress?: (percent: number) => void
    ): Promise<string> {
        return new Promise((resolve, reject) => {
            ffmpeg(inputPath)
                .output(outputFilePath)
                .videoCodec('copy')
                .audioCodec('copy')
                .outputOptions(['-movflags +faststart'])
                .on('progress', (progress) => {
                    if (progress.percent) {
                        const percent = Math.round(progress.percent);
                        this.logger.log(`Прогресс копирования: ${percent}%`);
                        onProgress?.(percent);
                    }
                })
                .on('end', () => {
                    this.logger.log(`✅ Копирование завершено (без перекодирования): ${outputFilePath}`);
                    resolve(outputFilePath);
                })
                .on('error', (err) => {
                    reject(err);
                })
                .run();
        });
    }

    /**
     * Перекодирование с оптимизацией (медленнее, но совместимо со всеми форматами)
     */
    private convertWithReencode(
        inputPath: string,
        outputFilePath: string,
        onProgress?: (percent: number) => void
    ): Promise<string> {
        return new Promise((resolve, reject) => {
            ffmpeg(inputPath)
                .output(outputFilePath)
                .videoCodec('libx264')
                .audioCodec('aac')
                .outputOptions([
                    `-preset ${this.preset}`,
                    `-crf ${this.crf}`,
                    '-movflags +faststart',
                    '-threads 0',
                ])
                .on('progress', (progress) => {
                    if (progress.percent) {
                        const percent = Math.round(progress.percent);
                        this.logger.log(`Прогресс перекодирования: ${percent}%`);
                        onProgress?.(percent);
                    }
                })
                .on('end', () => {
                    this.logger.log(`✅ Перекодирование завершено: ${outputFilePath}`);
                    resolve(outputFilePath);
                })
                .on('error', (err) => {
                    this.logger.error(`Ошибка перекодирования: ${err.message}`);
                    reject(err);
                })
                .run();
        });
    }

    isVideoFile(fileName: string): boolean {
        const videoExtensions = ['.mkv', '.avi', '.mov', '.wmv', '.flv', '.webm', '.mp4', '.m4v', '.mpeg', '.mpg'];
        const ext = path.extname(fileName).toLowerCase();
        return videoExtensions.includes(ext);
    }

}

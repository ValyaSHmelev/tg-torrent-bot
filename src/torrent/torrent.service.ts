import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class TorrentService implements OnModuleInit {
    private readonly logger = new Logger(TorrentService.name)
    private client: any//WebTorrent.Instance
    private readonly downloadPath: string = 'downloads/raw'
    private progressInterval: number

    constructor(private configService: ConfigService) { }

    async onModuleInit() {
        const WebTorrent = ((await import('webtorrent')).default)
        this.client = new WebTorrent()

        this.progressInterval = this.configService.get<number>('PROGRESS_INTERVAL', 5000)

        // Создаем папку для загрузок, если её нет
        if (!fs.existsSync(this.downloadPath)) {
            fs.mkdirSync(this.downloadPath, { recursive: true });
            this.logger.log(`Создана папка для загрузок: ${this.downloadPath}`);
        }

        this.logger.log('WebTorrent клиент инициализирован');
    }

    async downloadTorrent(
        torrentId: string,
        onStart?: (name: string) => void,
        onComplete?: (name: string, files: string[], filePaths: string[]) => void,
        onError?: (error: Error) => void,
        onProgress?: (progress: number, downloadSpeed: number, downloaded: number, total: number) => void,
    ): Promise<void> {
        try {
            this.logger.log(`Начинаем загрузку: ${torrentId}`);

            this.client.add(torrentId, { path: this.downloadPath }, (torrent) => {
                this.logger.log(`Торрент добавлен: ${torrent.name}`);

                // Уведомление о начале загрузки
                if (onStart) {
                    onStart(torrent.name);
                }

                const progressInterval = setInterval(() => {
                    const progress = Math.round(torrent.progress * 100);
                    const downloadSpeed = torrent.downloadSpeed;
                    const downloaded = torrent.downloaded;
                    const total = torrent.length;

                    this.logger.log(
                        `Прогресс: ${progress}% | ` +
                        `Скорость: ${this.formatBytes(downloadSpeed)}/s | ` +
                        `Загружено: ${this.formatBytes(downloaded)} / ${this.formatBytes(total)}`
                    );

                    if (onProgress) {
                        onProgress(progress, downloadSpeed, downloaded, total);
                    }
                }, this.progressInterval);

                // Отслеживание завершения
                torrent.on('done', () => {
                    clearInterval(progressInterval);
                    this.logger.log(`Загрузка завершена: ${torrent.name}`);

                    const fileNames = torrent.files.map(file => file.name);
                    const filePaths = torrent.files.map(file => path.join(this.downloadPath, file.path));

                    // Удаляем торрент после завершения загрузки
                    setTimeout(() => {
                        torrent.destroy({ destroyStore: false }, () => {
                            this.logger.log(`Торрент удален после завершения: ${torrent.name}`);
                        });
                    }, 5000);

                    if (onComplete) {
                        onComplete(torrent.name, fileNames, filePaths);
                    }
                });

                // Обработка ошибок
                torrent.on('error', (err: any) => {
                    this.logger.error(`Ошибка при загрузке: ${err.message}`);
                    if (onError) {
                        onError(err);
                    }
                });
            });
        } catch (error) {
            this.logger.error(`Ошибка: ${error.message}`);
            if (onError) {
                onError(error);
            }
        }
    }

    private formatBytes(bytes: number): string {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    }

}

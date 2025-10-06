import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
// import WebTorrent from 'webtorrent';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class TorrentService implements OnModuleInit {
    private readonly logger = new Logger(TorrentService.name)
    private client: any//WebTorrent.Instance
    private downloadPath: string

    constructor(private configService: ConfigService) { }

    async onModuleInit() {
        const WebTorrent = ((await import('webtorrent')).default)
        this.client = new WebTorrent()

        this.downloadPath = this.configService.get<string>('DOWNLOAD_PATH', 'downloads')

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
        onComplete?: (name: string, files: string[]) => void,
        onError?: (error: Error) => void,
    ): Promise<void> {
        try {
            this.logger.log(`Начинаем загрузку: ${torrentId}`);

            this.client.add(torrentId, { path: this.downloadPath }, (torrent) => {
                this.logger.log(`Торрент добавлен: ${torrent.name}`);

                // Уведомление о начале загрузки
                if (onStart) {
                    onStart(torrent.name);
                }

                // Отслеживание завершения
                torrent.on('done', () => {
                    this.logger.log(`Загрузка завершена: ${torrent.name}`);

                    const fileNames = torrent.files.map(file => file.name);

                    if (onComplete) {
                        onComplete(torrent.name, fileNames);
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

}

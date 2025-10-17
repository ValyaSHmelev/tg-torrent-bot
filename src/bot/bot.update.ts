import { Logger } from '@nestjs/common'
import { Update, Ctx, Start, Help, On, Message, InjectBot } from 'nestjs-telegraf'
import { TorrentService } from 'src/torrent/torrent.service'
import { VideoConverterService } from 'src/video-converter/video-converter.service'
import { Telegraf, Context, Input } from 'telegraf'
import * as fs from 'fs';
import * as path from 'path';
import { BotService } from './bot.service';
import { formatStatusMessage } from 'src/utils/message-formatters';

@Update()
export class BotUpdate {
    private readonly logger = new Logger(BotUpdate.name);

    constructor(
        private readonly torrentService: TorrentService,
        private readonly videoConverterService: VideoConverterService,
        private readonly botService: BotService,
    ) { }

    @Start()
    async start(@Ctx() ctx: Context) {
        await ctx.reply('Привет! Отправь мне .torrent файл или magnet-ссылку для скачивания.')
    }

    @Help()
    async help(@Ctx() ctx: Context) {
        await ctx.reply(
            'Доступные команды:\n' +
            '/start - Начать работу\n' +
            '/help - Показать помощь\n\n' +
            'Просто отправь .torrent файл или magnet-ссылку для скачивания.'
        )
    }

    @On('document')
    async handleDocument(@Ctx() ctx: Context, @Message('document') document: any) {
        const file = document;

        // Проверяем, что это .torrent файл
        if (!file.file_name?.endsWith('.torrent')) {
            await ctx.reply('❌ Пожалуйста, отправь .torrent файл');
            return;
        }

        try {
            // Получаем ссылку на файл
            const fileLink = await ctx.telegram.getFileLink(file.file_id);

            console.log(fileLink);
            

            await ctx.reply('⏳ Начинаю загрузку...');

            // Запускаем скачивание
            // await this.torrentService.downloadTorrent(
            //     fileLink.href,
            //     (name) => {
            //         ctx.reply(`📥 Загрузка начата: ${name}`);
            //     },
            //     async (name, files, filePaths) => {
            //         await ctx.reply(
            //             `✅ Загрузка завершена!\n\n` +
            //             `📁 Торрент: ${name}\n` +
            //             `📄 Файлов: ${files.length}\n\n` +
            //             `🔄 Начинаю обработку видео...`
            //         );
            //         await this.processAndSendVideos(ctx, filePaths);
            //     },
            //     (error) => {
            //         ctx.reply(`❌ Ошибка: ${error.message}`);
            //     }
            // );
        } catch (error: any) {
            await ctx.reply(`❌ Ошибка при обработке файла: ${error.message}`);
        }
    }

    @On('text')
    async handleText(@Ctx() ctx: Context, @Message('text') text: string) {
        if (!text.startsWith('magnet:?')) {
            await ctx.reply('❌ Отправь magnet-ссылку (начинается с magnet:?) или .torrent файл');
            return;
        }
        try {
            const chatId = ctx.chat?.id
            const message_id = ctx.message?.message_id;
            const torrentId = text;
            if (!chatId || !message_id) {
                return;
            }

            const statusMessage = await this.sendStatusMessage(ctx);
            const res = await this.botService.downloadTorrent({
                torrentId,
                meta: {
                    chatId: chatId.toString(),
                    message_id: message_id.toString(),
                    statusMessageId: statusMessage.message_id.toString()
                }
            });
            
        } catch (error) {
            await ctx.reply(`❌ Ошибка при обработке magnet-ссылки`);
            this.logger.error(`Ошибка при обработке magnet-ссылки`, error);
        }
    }
    // async handleText(@Ctx() ctx: Context, @Message('text') text: string) {
    //     // Проверяем, что это magnet-ссылка
    //     if (!text.startsWith('magnet:?')) {
    //         await ctx.reply('❌ Отправь magnet-ссылку (начинается с magnet:?) или .torrent файл');
    //         return;
    //     }

    //     try {
    //         await ctx.reply('⏳ Начинаю загрузку...');

    //         // Запускаем скачивание
    //         await this.torrentService.downloadTorrent(
    //             text,
    //             (name) => {
    //                 ctx.reply(`📥 Загрузка начата: ${name}`);
    //             },
    //             async (name, files, filePaths) => {
    //                 await ctx.reply(
    //                     `✅ Загрузка завершена!\n\n` +
    //                     `📁 Торрент: ${name}\n` +
    //                     `📄 Файлов: ${files.length}\n\n` +
    //                     `🔄 Начинаю обработку видео...`
    //                 );
    //                 await this.processAndSendVideos(ctx, filePaths);
    //             },
    //             (error) => {
    //                 ctx.reply(`❌ Ошибка: ${error.message}`);
    //             }
    //         );

    //     } catch (error: any) {
    //         await ctx.reply(`❌ Ошибка при обработке magnet-ссылки: ${error.message}`);
    //     }
    // }

    private async processAndSendVideos(ctx: Context, filePaths: string[]) {
        try {
            // Фильтруем только видео файлы
            const videoFiles = filePaths.filter(filePath =>
                this.videoConverterService.isVideoFile(filePath)
            );

            if (videoFiles.length === 0) {
                await ctx.reply('⚠️ Видео файлы не найдены в торренте');
                return;
            }

            await ctx.reply(`🎬 Найдено видео файлов: ${videoFiles.length}`);

            for (const videoFile of videoFiles) {
                try {
                    await ctx.reply(`🔄 Конвертирую видео...`);

                    // Конвертируем видео в MP4
                    const convertedPath = await this.videoConverterService.convertToMp4(
                        videoFile,
                        (percent) => {
                            // Можно отправлять обновления прогресса каждые 25%
                            if (percent % 25 === 0) {
                                ctx.reply(`⏳ Прогресс конвертации: ${percent}%`);
                            }
                        }
                    );

                    await ctx.reply(`📤 Отправляю видео...`);

                    // Отправляем видео в Telegram
                    await ctx.replyWithVideo(Input.fromLocalFile(convertedPath));

                    await ctx.reply(`✅ Видео успешно отправлено!`);
                } catch (error: any) {
                    await ctx.reply(`❌ Ошибка при обработке видео: ${error.message}`);
                }
            }
        } catch (error: any) {
            await ctx.reply(`❌ Ошибка при обработке видео: ${error.message}`);
        }
    }

    async sendStatusMessage(ctx: Context) {
        const statusMessage = await ctx.reply(
            formatStatusMessage('processing', 0),
            {
                reply_parameters: {
                    message_id: ctx.message?.message_id as number
                }
            }
        );
        return statusMessage;
    }

}
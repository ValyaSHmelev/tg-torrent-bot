import { Update, Ctx, Start, Help, On, Message } from 'nestjs-telegraf'
import { TorrentService } from 'src/torrent/torrent.service'
import { Context } from 'telegraf'

@Update()
export class BotUpdate {

    constructor(private readonly torrentService:TorrentService){}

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

            await ctx.reply('⏳ Начинаю загрузку...');

            // Запускаем скачивание
            await this.torrentService.downloadTorrent(
                fileLink.href,
                (name) => {
                    ctx.reply(`📥 Загрузка начата: ${name}`);
                },
                (name, files) => {
                    ctx.reply(
                        `✅ Загрузка завершена!\n\n` +
                        `📁 Торрент: ${name}\n` +
                        `📄 Файлов: ${files.length}\n\n` +
                        `Файлы сохранены в папку downloads`
                    );
                },
                (error) => {
                    ctx.reply(`❌ Ошибка: ${error.message}`);
                }
            );
        } catch (error: any) {
            await ctx.reply(`❌ Ошибка при обработке файла: ${error.message}`);
        }
    }

    @On('text')
    async handleText(@Ctx() ctx: Context, @Message('text') text: string) {
        // Проверяем, что это magnet-ссылка
        if (!text.startsWith('magnet:?')) {
            await ctx.reply('❌ Отправь magnet-ссылку (начинается с magnet:?) или .torrent файл');
            return;
        }

        try {
            await ctx.reply('⏳ Начинаю загрузку...');

            // Запускаем скачивание
            await this.torrentService.downloadTorrent(
                text,
                (name) => {
                    ctx.reply(`📥 Загрузка начата: ${name}`);
                },
                (name, files) => {
                    ctx.reply(
                        `✅ Загрузка завершена!\n\n` +
                        `📁 Торрент: ${name}\n` +
                        `📄 Файлов: ${files.length}\n\n` +
                        `Файлы сохранены в папку downloads`
                    );
                },
                (error) => {
                    ctx.reply(`❌ Ошибка: ${error.message}`);
                }
            );
        } catch (error: any) {
            await ctx.reply(`❌ Ошибка при обработке magnet-ссылки: ${error.message}`);
        }
    }

}
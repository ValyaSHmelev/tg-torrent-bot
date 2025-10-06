import { Update, Ctx, Start, Help } from 'nestjs-telegraf'
import { Context } from 'telegraf'

@Update()
export class BotUpdate {

    @Start()
    async start(@Ctx() ctx: Context){
        await ctx.reply('Привет! Отправь мне .torrent файл или magnet-ссылку для скачивания.')
    }

    @Help()
    async help(@Ctx() ctx: Context){
        await ctx.reply(
            'Доступные команды:\n' +
            '/start - Начать работу\n' +
            '/help - Показать помощь\n\n' +
            'Просто отправь .torrent файл или magnet-ссылку для скачивания.'
        )
    }
}
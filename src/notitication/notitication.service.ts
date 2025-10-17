import { Injectable } from '@nestjs/common';
import { NotificationType } from './notification.type';
import { InjectBot } from 'nestjs-telegraf';
import { Telegraf } from 'telegraf';
import { formatStatusMessage } from 'src/utils/message-formatters';

@Injectable()
export class NotiticationService {

    constructor(
        @InjectBot() private readonly bot: Telegraf,
    ){}

    async hadnleTorrentNotification(notification: NotificationType) {
        const { chatId, message_id, statusMessageId } = notification.meta;

        if(notification.status === 'start_donwload') {
            await this.bot.telegram.editMessageText(
                chatId, 
                statusMessageId as number,
                undefined,
                formatStatusMessage('обрабатывается', 0),
            );
        }

        if(notification.status === 'progress_donwload') {
            await this.bot.telegram.editMessageText(
                chatId, 
                statusMessageId as number,
                undefined,
                formatStatusMessage('скачивается', notification.meta.progress as number),
            );
        }

        if(notification.status === 'end_donwload') {
            await this.bot.telegram.editMessageText(
                chatId, 
                statusMessageId as number,
                undefined,
                formatStatusMessage('скачивание завершено', 100),
            );
        }
        
        
    }

    async replyOnMessage(chatId: string, message_id: string, text: string) {
        await this.bot.telegram.sendMessage(
            chatId,
            text,
            {
                reply_parameters: {
                    message_id: parseInt(message_id)
                }
            }
        );
    }

}

export type NotificationType = {
    status: 'start_donwload' | 'progress_donwload' | 'end_donwload' | 'error',
    meta: {
        chatId: string,
        message_id: string,
        [key: string]: string | number | boolean
    }
}
export const formatStatusMessage = (status: string, progress: number) => {
    return `📊 Статус загрузки: ${status}` +
    `\n\n` +
    `⏳ Прогресс: ${progress}%`;
}
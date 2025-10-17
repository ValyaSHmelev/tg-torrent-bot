import { Controller, Post, Body } from '@nestjs/common';
import { NotiticationService } from './notitication.service';
import type { NotificationType } from './notification.type';

@Controller('notitication')
export class NotiticationController {
  constructor(private readonly notiticationService: NotiticationService) {}

  @Post('torrent')
  async hadnleTorrentNotification(@Body() notification: NotificationType) {
    return this.notiticationService.hadnleTorrentNotification(notification);
  }
}

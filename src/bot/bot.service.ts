import { Injectable } from '@nestjs/common';
import { InjectBot } from 'nestjs-telegraf';
import { Telegraf } from 'telegraf';
import { HttpService } from '@nestjs/axios';
import { DownloadTorrentDto } from './dto/download-torrent.dto';
import { ConfigService } from '@nestjs/config';
import { DownloadTorrentResultDto } from './dto/download-torrent-result.dto';

@Injectable()
export class BotService {
    private torrentClientUrl: string;

    constructor(
        private readonly httpService: HttpService,
        private readonly configService: ConfigService
    ) {
        this.torrentClientUrl = this.configService.getOrThrow<string>('TORRENT_CLIENT_URL');
    }

    async downloadTorrent(dto: DownloadTorrentDto): Promise<DownloadTorrentResultDto> {
        const res = await this.httpService.axiosRef
            .post(`${this.torrentClientUrl}/webtorrent/download`, dto);
        return res.data;
    }

}
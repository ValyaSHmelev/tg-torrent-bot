import { Module } from "@nestjs/common";
import { BotUpdate } from "./bot.update";
import { TorrentModule } from "src/torrent/torrent.module";
import { VideoConverterModule } from "src/video-converter/video-converter.module";
import { BotService } from './bot.service';
import { HttpModule } from "@nestjs/axios";
import { NotiticationModule } from 'src/notitication/notitication.module';

@Module({
    imports:[TorrentModule, VideoConverterModule, HttpModule, NotiticationModule],
    providers:[BotUpdate, BotService]
})
export class BotModule{}
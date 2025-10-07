import { Module } from "@nestjs/common";
import { BotUpdate } from "./bot.update";
import { TorrentModule } from "src/torrent/torrent.module";
import { VideoConverterModule } from "src/video-converter/video-converter.module";


@Module({
    imports:[TorrentModule, VideoConverterModule],
    providers:[BotUpdate]
})
export class BotModule{}
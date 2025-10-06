import { Module } from "@nestjs/common";
import { BotUpdate } from "./bot.update";
import { TorrentModule } from "src/torrent/torrent.module";


@Module({
    imports:[TorrentModule],
    providers:[BotUpdate]
})
export class BotModule{}
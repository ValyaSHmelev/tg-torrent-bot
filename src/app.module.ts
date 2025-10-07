import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TelegrafModule } from 'nestjs-telegraf';
import { BotModule } from './bot/bot.module';
import { VideoConverterModule } from './video-converter/video-converter.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true
    }),
    TelegrafModule.forRootAsync({
      inject:[ConfigService],
      useFactory: (configService: ConfigService) => ({
        token: configService.getOrThrow('BOT_TOKEN')
      })
    }),
    BotModule,
    VideoConverterModule
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}

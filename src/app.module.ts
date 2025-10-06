import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TelegrafModule } from 'nestjs-telegraf';
import { BotModule } from './bot/bot.module';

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
    BotModule
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}

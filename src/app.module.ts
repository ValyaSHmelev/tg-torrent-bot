import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TelegrafModule, TelegrafModuleOptions } from 'nestjs-telegraf';
import { BotModule } from './bot/bot.module';
import { VideoConverterModule } from './video-converter/video-converter.module';
import { NotiticationModule } from './notitication/notitication.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true
    }),
    TelegrafModule.forRootAsync({
      inject:[ConfigService],
      useFactory: (configService: ConfigService) => {
        const token = configService.getOrThrow('BOT_TOKEN');
        const botApiUrl = configService.get('TELEGRAM_BOT_API_URL', 'https://api.telegram.org');
        
        const config: TelegrafModuleOptions = {
          token,
          options:{
            telegram:{
              apiRoot: botApiUrl
            }
          }
        };
        
        return config;
      }
    }),
    BotModule,
    VideoConverterModule,
    NotiticationModule
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}

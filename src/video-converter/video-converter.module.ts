import { Module } from '@nestjs/common';
import { VideoConverterService } from './video-converter.service';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [ConfigModule],
  providers: [VideoConverterService],
  exports: [VideoConverterService]
})
export class VideoConverterModule {}
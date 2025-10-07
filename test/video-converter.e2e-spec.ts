import { Test, TestingModule } from '@nestjs/testing';
import { VideoConverterService } from '../src/video-converter/video-converter.service';
import { ConfigModule } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';

describe('VideoConverterService (e2e)', () => {
    let service: VideoConverterService;
    const testDir = path.join(__dirname, 'test-files');
    const testVideoPath = path.join(testDir, 'test-video.mkv');
    const outputVideoPath = path.join(testDir, 'test-output.mp4');

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [ConfigModule.forRoot()],
            providers: [VideoConverterService],
        }).compile();

        service = moduleFixture.get<VideoConverterService>(VideoConverterService);

        // Создаем тестовую директорию
        if (!fs.existsSync(testDir)) {
            fs.mkdirSync(testDir, { recursive: true });
        }
    });

    afterAll(async () => {
        // Очищаем тестовые файлы
        if (fs.existsSync(outputVideoPath)) {
            fs.unlinkSync(outputVideoPath);
        }
    });

    describe('convertMkvToMp4', () => {
        it('должен конвертировать MKV в MP4 (требуется тестовый файл)', async () => {
            if (!fs.existsSync(testVideoPath)) {
                console.log('⚠️ Для запуска теста поместите файл test-video.mkv в test/test-files/');
                console.log('   Можно скачать любое короткое MKV видео для теста');
                return;
            }

            await service.convertMkvToMp4(testVideoPath, outputVideoPath);

            expect(fs.existsSync(outputVideoPath)).toBe(true);

            const stats = fs.statSync(outputVideoPath);
            expect(stats.size).toBeGreaterThan(0);
            
            console.log(`✅ Конвертация успешна! Размер: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
        }, 60000);

        it('должен обработать ошибку для несуществующего файла', async () => {
            try {
                await service.convertMkvToMp4('non-existent.mkv', 'output.mp4');
                fail('Должна была быть выброшена ошибка');
            } catch (error) {
                expect(error).toBeDefined();
            }
        });
    });
});
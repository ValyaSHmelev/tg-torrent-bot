import { Test, TestingModule } from '@nestjs/testing';
import { VideoConverterService } from '../src/video-converter/video-converter.service';
import { ConfigModule } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';

describe('VideoConverterService (e2e)', () => {
    let service: VideoConverterService;
    const testDir = path.join(__dirname, 'test-files');
    const testVideoPath = path.join(testDir, 'test-video.mkv');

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
        // Очищаем тестовые файлы из downloads/converted
        const convertedDir = path.join(process.cwd(), 'downloads', 'converted');
        if (fs.existsSync(convertedDir)) {
            const files = fs.readdirSync(convertedDir);
            files.forEach(file => {
                if (file.startsWith('test-video')) {
                    fs.unlinkSync(path.join(convertedDir, file));
                }
            });
        }
    });

    describe('convertToMp4', () => {
        it('должен конвертировать MKV в MP4 (требуется тестовый файл)', async () => {
            if (!fs.existsSync(testVideoPath)) {
                console.log('⚠️ Для запуска теста поместите файл test-video.mkv в test/test-files/');
                console.log('   Можно скачать любое короткое MKV видео для теста');
                return;
            }

            const outputPath = await service.convertToMp4(testVideoPath);

            expect(outputPath).toBeDefined();
            expect(fs.existsSync(outputPath)).toBe(true);
            expect(outputPath).toContain(path.join('downloads', 'converted'));
            expect(outputPath).toMatch(/\.mp4$/);

            const stats = fs.statSync(outputPath);
            expect(stats.size).toBeGreaterThan(0);
            
            console.log(`✅ Конвертация успешна! Размер: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
            console.log(`📁 Файл сохранен: ${outputPath}`);
        }, 60000);

        it('должен обработать ошибку для несуществующего файла', async () => {
            await expect(service.convertToMp4('non-existent.mkv')).rejects.toThrow();
        });

        it('должен отслеживать прогресс конвертации', async () => {
            if (!fs.existsSync(testVideoPath)) {
                console.log('⚠️ Пропуск теста: нет тестового файла');
                return;
            }

            const progressUpdates: number[] = [];
            
            await service.convertToMp4(testVideoPath, (percent) => {
                progressUpdates.push(percent);
            });

            expect(progressUpdates.length).toBeGreaterThan(0);
            console.log(`📊 Получено обновлений прогресса: ${progressUpdates.length}`);
        }, 60000);
    });

    describe('isVideoFile', () => {
        it('должен определять видео файлы по расширению', () => {
            expect(service.isVideoFile('video.mkv')).toBe(true);
            expect(service.isVideoFile('video.mp4')).toBe(true);
            expect(service.isVideoFile('video.avi')).toBe(true);
            expect(service.isVideoFile('video.mov')).toBe(true);
            expect(service.isVideoFile('video.wmv')).toBe(true);
            expect(service.isVideoFile('video.flv')).toBe(true);
            expect(service.isVideoFile('video.webm')).toBe(true);
        });

        it('должен отклонять не-видео файлы', () => {
            expect(service.isVideoFile('document.txt')).toBe(false);
            expect(service.isVideoFile('image.jpg')).toBe(false);
            expect(service.isVideoFile('audio.mp3')).toBe(false);
            expect(service.isVideoFile('archive.zip')).toBe(false);
        });

        it('должен работать с полными путями', () => {
            expect(service.isVideoFile('/path/to/video.mkv')).toBe(true);
            expect(service.isVideoFile('C:\\Users\\video.mp4')).toBe(true);
            expect(service.isVideoFile('/path/to/file.txt')).toBe(false);
        });

        it('должен быть регистронезависимым', () => {
            expect(service.isVideoFile('VIDEO.MKV')).toBe(true);
            expect(service.isVideoFile('Video.Mp4')).toBe(true);
            expect(service.isVideoFile('VIDEO.TXT')).toBe(false);
        });
    });
});
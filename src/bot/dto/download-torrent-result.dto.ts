export class DownloadTorrentResultDto {
    infoHash: string;
    name: string;
    status: 'downloading' | 'completed' | 'error';
    size?: number;
    filesCount?: number;
    error?: string;
  }
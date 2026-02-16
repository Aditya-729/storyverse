import ffmpeg from 'fluent-ffmpeg'
import { promises as fs } from 'fs'
import path from 'path'
import os from 'os'

export interface VideoAdapter {
  createSceneVideo(
    imagePath: string,
    audioPath: string,
    durationSeconds: number,
    outputPath: string
  ): Promise<void>
  mergeVideos(videoPaths: string[], outputPath: string): Promise<void>
}

export class FFmpegVideoAdapter implements VideoAdapter {
  async createSceneVideo(
    imagePath: string,
    audioPath: string,
    durationSeconds: number,
    outputPath: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      // Ensure output directory exists
      const outputDir = path.dirname(outputPath)
      fs.mkdir(outputDir, { recursive: true }).catch(() => {})

      ffmpeg()
        .input(imagePath)
        .input(audioPath)
        .complexFilter([
          // Scale image to 1920x1080
          '[0:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2[scaled]',
          // Add slow zoom effect
          '[scaled]zoompan=z=1.05:d=125:x=iw/2-(iw/zoom/2):y=ih/2-(ih/zoom/2)[zoomed]',
          // Set duration
          `[zoomed]setpts=PTS-STARTPTS,scale=1920:1080[video]`,
        ])
        .outputOptions([
          '-map [video]',
          '-map 1:a',
          '-c:v libx264',
          '-preset medium',
          '-crf 23',
          '-c:a aac',
          '-b:a 192k',
          '-shortest',
          '-t', durationSeconds.toString(),
          '-pix_fmt yuv420p',
        ])
        .output(outputPath)
        .on('end', () => resolve())
        .on('error', (err) => reject(new Error(`FFmpeg error: ${err.message}`)))
        .run()
    })
  }

  async mergeVideos(videoPaths: string[], outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      // Ensure output directory exists
      const outputDir = path.dirname(outputPath)
      fs.mkdir(outputDir, { recursive: true }).catch(() => {})

      // Create concat file
      const concatFilePath = path.join(os.tmpdir(), `concat-${Date.now()}.txt`)
      const concatContent = videoPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n')

      fs.writeFile(concatFilePath, concatContent)
        .then(() => {
          ffmpeg()
            .input(concatFilePath)
            .inputOptions(['-f', 'concat', '-safe', '0'])
            .outputOptions([
              '-c copy', // Stream copy for faster merging
            ])
            .output(outputPath)
            .on('end', () => {
              fs.unlink(concatFilePath).catch(() => {})
              resolve()
            })
            .on('error', (err) => {
              fs.unlink(concatFilePath).catch(() => {})
              reject(new Error(`FFmpeg merge error: ${err.message}`))
            })
            .run()
        })
        .catch(reject)
    })
  }
}

// Mock implementation for testing
export class MockVideoAdapter implements VideoAdapter {
  async createSceneVideo(
    imagePath: string,
    audioPath: string,
    durationSeconds: number,
    outputPath: string
  ): Promise<void> {
    // Create a minimal MP4 file
    const mockVideo = Buffer.alloc(1024)
    await fs.writeFile(outputPath, mockVideo)
  }

  async mergeVideos(videoPaths: string[], outputPath: string): Promise<void> {
    // Create a minimal merged MP4 file
    const mockVideo = Buffer.alloc(2048)
    await fs.writeFile(outputPath, mockVideo)
  }
}

// Factory function
export function createVideoAdapter(): VideoAdapter {
  if (process.env.NODE_ENV === 'test' || process.env.VIDEO_PROVIDER === 'mock') {
    return new MockVideoAdapter()
  }

  return new FFmpegVideoAdapter()
}

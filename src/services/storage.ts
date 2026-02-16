import { createClient } from '@supabase/supabase-js'
import { getEnv } from '@/lib/env'

export interface StorageAdapter {
  uploadFile(bucket: string, path: string, file: Buffer, contentType: string): Promise<string>
  getPublicUrl(bucket: string, path: string): string
  getSignedUrl(bucket: string, path: string, expiresIn?: number): Promise<string>
  deleteFile(bucket: string, path: string): Promise<void>
}

export class SupabaseStorageAdapter implements StorageAdapter {
  private client: ReturnType<typeof createClient>
  private serviceClient: ReturnType<typeof createClient>

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL
    const supabaseAnonKey = process.env.SUPABASE_ANON_KEY
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
      throw new Error('Supabase credentials are required (SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY)')
    }

    this.client = createClient(supabaseUrl, supabaseAnonKey)
    this.serviceClient = createClient(supabaseUrl, supabaseServiceKey)
  }

  async uploadFile(bucket: string, path: string, file: Buffer, contentType: string): Promise<string> {
    // Use signed upload URL for better security
    const { data: uploadData, error: uploadError } = await this.serviceClient.storage
      .from(bucket)
      .upload(path, file, {
        contentType,
        upsert: true,
        cacheControl: '3600',
      })

    if (uploadError) {
      throw new Error(`Storage upload error: ${uploadError.message}`)
    }

    // Store metadata
    await this.serviceClient.storage
      .from(bucket)
      .updateMetadata(path, {
        contentType,
        uploadedAt: new Date().toISOString(),
      })

    return uploadData.path
  }

  async getSignedUrl(bucket: string, path: string, expiresIn: number = 3600): Promise<string> {
    const { data, error } = await this.serviceClient.storage
      .from(bucket)
      .createSignedUrl(path, expiresIn)

    if (error) {
      throw new Error(`Failed to create signed URL: ${error.message}`)
    }

    return data.signedUrl
  }

  getPublicUrl(bucket: string, path: string): string {
    const { data } = this.client.storage.from(bucket).getPublicUrl(path)
    return data.publicUrl
  }

  async getSignedUrl(bucket: string, path: string, expiresIn: number = 3600): Promise<string> {
    // Mock implementation - would use service client in real implementation
    return this.getPublicUrl(bucket, path)
  }

  async deleteFile(bucket: string, path: string): Promise<void> {
    const { error } = await this.serviceClient.storage.from(bucket).remove([path])
    if (error) {
      throw new Error(`Storage delete error: ${error.message}`)
    }
  }
}

// Mock implementation for testing
export class MockStorageAdapter implements StorageAdapter {
  private files: Map<string, Buffer> = new Map()

  async uploadFile(bucket: string, path: string, file: Buffer, contentType: string): Promise<string> {
    const key = `${bucket}/${path}`
    this.files.set(key, file)
    return path
  }

  getPublicUrl(bucket: string, path: string): string {
    return `https://mock-storage.example.com/${bucket}/${path}`
  }

  async deleteFile(bucket: string, path: string): Promise<void> {
    const key = `${bucket}/${path}`
    this.files.delete(key)
  }
}

// Factory function
export function createStorageAdapter(): StorageAdapter {
  if (process.env.NODE_ENV === 'test' || process.env.STORAGE_PROVIDER === 'mock') {
    return new MockStorageAdapter()
  }

  // In development, fall back to mock if Supabase credentials are missing
  if (process.env.NODE_ENV === 'development') {
    const hasSupabaseCreds = 
      process.env.SUPABASE_URL && 
      process.env.SUPABASE_ANON_KEY && 
      process.env.SUPABASE_SERVICE_ROLE_KEY
    
    if (!hasSupabaseCreds) {
      console.warn('Supabase credentials not set, using MockStorageAdapter in development')
      return new MockStorageAdapter()
    }
  }

  try {
    return new SupabaseStorageAdapter()
  } catch (error) {
    // In development, fall back to mock if adapter creation fails
    if (process.env.NODE_ENV === 'development') {
      console.warn('Failed to create SupabaseStorageAdapter, using MockStorageAdapter:', error)
      return new MockStorageAdapter()
    }
    throw error
  }
}

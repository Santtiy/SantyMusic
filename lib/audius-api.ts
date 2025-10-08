import type { SongNode } from "@/types/doubly-linked-list"

export interface AudiusTrack {
  id: string
  title: string
  user: {
    name: string
    handle: string
  }
  duration: number
  genre: string
  mood?: string
  artwork?: {
    "150x150"?: string
    "480x480"?: string
    "1000x1000"?: string
  }
  stream_url?: string
}

class AudiusAPI {
  private readonly baseUrl = "https://discoveryprovider.audius.co"
  private readonly appName = "SantyMusic"

  async searchTracks(query: string, limit = 10): Promise<SongNode[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/v1/tracks/search?query=${encodeURIComponent(query)}&limit=${limit}&app_name=${this.appName}`,
      )
      if (!response.ok) throw new Error(`Audius API error: ${response.status}`)

      const data = await response.json()
      if (!data.data || data.data.length === 0) return []

      return data.data.map((track: AudiusTrack) => this.convertAudiusTrack(track))
    } catch {
      return []
    }
  }

  async getTrendingTracks(limit = 10): Promise<SongNode[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/v1/tracks/trending?limit=${limit}&app_name=${this.appName}`,
      )
      if (!response.ok) throw new Error(`Audius API error: ${response.status}`)

      const data = await response.json()
      if (!data.data || data.data.length === 0) return []

      return data.data.map((track: AudiusTrack) => this.convertAudiusTrack(track))
    } catch {
      return []
    }
  }

  private convertAudiusTrack(track: AudiusTrack): SongNode {
    const duration = this.formatDuration(track.duration)
    const audioUrl = track.stream_url || this.getStreamUrl(track.id)
    const imageUrl =
      track.artwork?.["480x480"] || track.artwork?.["1000x1000"] || "/abstract-soundscape.png"

    return {
      id: track.id,
      title: track.title,
      artist: track.user.name,
      duration,
      audioUrl,
      imageUrl,
      genre: track.genre,
      prev: null,
      next: null,
    }
  }

  private getStreamUrl(trackId: string): string {
    return `${this.baseUrl}/v1/tracks/${trackId}/stream?app_name=${this.appName}`
  }

  private formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`
  }
}

export const audiusAPI = new AudiusAPI()
export type { SongNode as Song } from "@/types/doubly-linked-list"



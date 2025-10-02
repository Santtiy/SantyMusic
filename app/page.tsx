"use client"

import type React from "react"

import { useState, useRef, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Play, Pause, SkipBack, SkipForward, Search, Music, Plus, Trash2 } from "lucide-react"
import { DoublyLinkedList, type SongNode } from "@/types/doubly-linked-list"
import { audiusAPI, type Song } from "@/lib/audius-api"
import Image from "next/image"

const sampleSongs: Song[] = []

export default function MusicPlayer() {
  const [searchResults, setSearchResults] = useState<Song[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [songsWithoutPreview, setSongsWithoutPreview] = useState<Song[]>([])
  const [isSearchMode, setIsSearchMode] = useState(false)

  const playlist = useMemo(() => {
    const list = new DoublyLinkedList()
    sampleSongs.forEach((song) => list.append(song))
    return list
  }, [])    

  const [currentSong, setCurrentSong] = useState<SongNode | null>(playlist.getCurrentSong())
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [displayedSongs, setDisplayedSongs] = useState<SongNode[]>(playlist.toArray())

  const audioRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    const searchAudius = async () => {
      if (!searchQuery.trim()) {
        setSearchResults([])
        setDisplayedSongs(playlist.toArray())
        setIsSearching(false)
        setSongsWithoutPreview([])
        return
      }

      setIsSearching(true)
      try {
        console.log(" Searching Audius for:", searchQuery)
        const tracks = await audiusAPI.searchTracks(searchQuery, 10)
        setSearchResults(tracks)

        const withoutPreview = tracks.filter((song) => !song.audioUrl || song.audioUrl.includes("/placeholder.mp3"))
        setSongsWithoutPreview(withoutPreview)

        console.log(" Found tracks:", tracks.length)
        console.log(
          " Tracks without preview:",
          withoutPreview.length,
          withoutPreview.map((s) => s.title),
        )
      } catch (error) {
        console.error(" Search error:", error)
        setSearchResults([])
        setSongsWithoutPreview([])
      } finally {
        setIsSearching(false)
      }
    }

    const debounceTimer = setTimeout(searchAudius, 300)
    return () => clearTimeout(debounceTimer)
  }, [searchQuery, playlist])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const updateTime = () => setCurrentTime(audio.currentTime)
    const updateDuration = () => setDuration(audio.duration)

    const handleError = (error: Event) => {
      console.error(" Audio error:", error)
      setIsPlaying(false)
    }

    const handleCanPlay = () => {
      console.log(" Audio ready to play")
    }

    audio.addEventListener("timeupdate", updateTime)
    audio.addEventListener("loadedmetadata", updateDuration)
    audio.addEventListener("ended", handleNext)
    audio.addEventListener("error", handleError)
    audio.addEventListener("canplay", handleCanPlay)

    return () => {
      audio.removeEventListener("timeupdate", updateTime)
      audio.removeEventListener("loadedmetadata", updateDuration)
      audio.removeEventListener("ended", handleNext)
      audio.removeEventListener("error", handleError)
      audio.removeEventListener("canplay", handleCanPlay)
    }
  }, [currentSong])

  const togglePlay = () => {
    const audio = audioRef.current
    if (!audio || !currentSong) {
      console.log(" No audio source available for playback")
      return
    }

    const expectedSrc =
      !currentSong.audioUrl || currentSong.audioUrl.includes("/placeholder.mp3")
        ? "/placeholder.mp3?demo=true"
        : currentSong.audioUrl

    if (audio.src !== expectedSrc) {
      console.log(" Setting new audio source for:", currentSong.title)
      audio.src = expectedSrc
    }

    if (isPlaying) {
      console.log(" Pausing audio")
      audio.pause()
    } else {
      console.log(" Playing audio from position:", audio.currentTime)
      audio.play().catch((error) => {
        console.error(" Playback failed:", error.message)
        setIsPlaying(false)
        console.log(" Audio playback not available for this track")
      })
    }
    setIsPlaying(!isPlaying)
  }

  const handlePrevious = () => {
    const previousSong = playlist.previous()
    if (previousSong) {
      setCurrentSong(previousSong)
      setIsPlaying(false)
      setCurrentTime(0)
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.currentTime = 0
      }
    }
  }

  const handleNext = () => {
    const nextSong = playlist.next()
    if (nextSong) {
      setCurrentSong(nextSong)
      setIsPlaying(false)
      setCurrentTime(0)
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.currentTime = 0
      }
    }
  }

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60)
    const seconds = Math.floor(time % 60)
    return `${minutes}:${seconds.toString().padStart(2, "0")}`
  }

  const handleSongSelect = (song: Song) => {
    if (searchQuery.trim()) {
      playlist.append(song)
      const selectedSong = playlist.setCurrentById(song.id)
      if (selectedSong) {
        if (currentSong?.id !== song.id) {
          setCurrentSong(selectedSong)
          setIsPlaying(false)
          setCurrentTime(0)
          if (audioRef.current) {
            audioRef.current.pause()
            audioRef.current.currentTime = 0
          }
        }
        setDisplayedSongs(playlist.toArray())
      }
    } else {
      const selectedSong = playlist.setCurrentById(song.id)
      if (selectedSong) {
        if (currentSong?.id !== song.id) {
          setCurrentSong(selectedSong)
          setIsPlaying(false)
          setCurrentTime(0)
          if (audioRef.current) {
            audioRef.current.pause()
            audioRef.current.currentTime = 0
          }
        }
      }
    }
  }

  const handleAddSong = (song: Song, event: React.MouseEvent) => {
    event.stopPropagation()
    playlist.append(song)
    if (!currentSong) {
      const newCurrentSong = playlist.setCurrentById(song.id)
      if (newCurrentSong) {
        setCurrentSong(newCurrentSong)
      }
    }
    setDisplayedSongs(playlist.toArray())
  }

  const handleRemoveSong = (songId: string, event: React.MouseEvent) => {
    event.stopPropagation()

    if (currentSong?.id === songId && isPlaying) {
      setIsPlaying(false)
      if (audioRef.current) {
        audioRef.current.pause()
      }
    }

    const removed = playlist.remove(songId)
    if (removed) {
      const newCurrentSong = playlist.getCurrentSong()
      setCurrentSong(newCurrentSong)
      setDisplayedSongs(playlist.toArray())

      console.log(` Canción eliminada: ${songId}`)
    }
  }

  const toggleSearchMode = () => {
    if (isSearchMode) {
      setIsSearchMode(false)
      setSearchQuery("")
      setSearchResults([])
      setSongsWithoutPreview([])
      setDisplayedSongs(playlist.toArray())
    } else {
      setIsSearchMode(true)
    }
  }

  const clearSearch = () => {
    setSearchQuery("")
    setSearchResults([])
    setSongsWithoutPreview([])
  }

  if (!currentSong && playlist.isEmpty()) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border/50 backdrop-blur-sm bg-background/80 sticky top-0 z-50">
          <div className="container mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center music-glow">
                  <Music className="w-5 h-5 text-primary-foreground" />
                </div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  SantyMusic
                </h1>
                <div className="text-xs bg-purple-500/20 text-purple-400 px-2 py-1 rounded-full">Audius Ready</div>
              </div>
              <div className="text-sm text-muted-foreground">0 canciones</div>
            </div>
          </div>
        </header>

        <div className="container mx-auto px-6 py-8">
          <div className="max-w-2xl mx-auto mb-12">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
              <Input
                type="text"
                placeholder="Buscar en Audius para agregar canciones..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 h-14 text-lg bg-card/50 border-border/50 focus:border-primary/50 focus:ring-primary/20"
              />
              {isSearching && (
                <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                  <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                </div>
              )}
            </div>
          </div>

          <div className="max-w-4xl mx-auto">
            {searchQuery ? (
              <>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-2xl font-bold">Resultados de Audius para "{searchQuery}"</h3>
                  <Button
                    variant="outline"
                    onClick={clearSearch}
                    className="text-primary border-primary/30 hover:bg-primary/10 bg-transparent"
                  >
                    <Search className="w-4 h-4 mr-2" />
                    Buscar más
                  </Button>
                </div>

                {songsWithoutPreview.length > 0 && (
                  <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                    <div className="flex items-start gap-3">
                      <div className="w-5 h-5 text-amber-500 mt-0.5">⚠️</div>
                      <div>
                        <h4 className="font-semibold text-amber-500 mb-2">
                          {songsWithoutPreview.length} canción{songsWithoutPreview.length !== 1 ? "es" : ""} sin
                          reproducción disponible
                        </h4>
                        <p className="text-sm text-muted-foreground mb-2">
                          Las siguientes canciones no se pueden reproducir directamente:
                        </p>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          {songsWithoutPreview.slice(0, 3).map((song) => (
                            <li key={song.id} className="flex items-center gap-2">
                              <span className="w-1 h-1 bg-amber-500 rounded-full"></span>
                              <span className="font-medium">{song.title}</span>
                              <span>por {song.artist}</span>
                            </li>
                          ))}
                          {songsWithoutPreview.length > 3 && (
                            <li className="text-amber-500/70">... y {songsWithoutPreview.length - 3} más</li>
                          )}
                        </ul>
                        <p className="text-xs text-muted-foreground mt-2">
                          Puedes agregarlas a tu biblioteca y escuchar audio de demostración.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {searchResults.map((song) => (
                    <Card
                      key={song.id}
                      className="p-4 cursor-pointer transition-all duration-300 hover:bg-card/80 border-border/50 bg-card/30"
                      onClick={() => handleSongSelect(song)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full overflow-hidden bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                            {song.imageUrl ? (
                              <Image
                                src={song.imageUrl || "/placeholder.svg"}
                                alt={`${song.title} artwork`}
                                width={48}
                                height={48}
                                className="object-cover rounded-full"
                              />
                            ) : (
                              <Music className="w-5 h-5 text-primary" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold text-foreground">{song.title}</h4>
                              {(!song.audioUrl || song.audioUrl.includes("/placeholder.mp3")) && (
                                <span className="text-xs bg-amber-500/20 text-amber-500 px-2 py-0.5 rounded-full">
                                  Demo Audio
                                </span>
                              )}
                              {song.genre && (
                                <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full">
                                  {song.genre}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">{song.artist}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => handleAddSong(song, e)}
                            className="text-primary hover:text-primary/80"
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                          <div className="text-sm text-muted-foreground">{song.duration}</div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>

                {searchResults.length === 0 && !isSearching && (
                  <div className="text-center py-12">
                    <Music className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <p className="text-xl text-muted-foreground">No se encontraron canciones en Audius</p>
                    <p className="text-muted-foreground">Intenta con otros términos de búsqueda</p>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-20">
                <Music className="w-24 h-24 text-muted-foreground mx-auto mb-6" />
                <h2 className="text-3xl font-bold mb-4">Tu biblioteca está vacía</h2>
                <p className="text-xl text-muted-foreground mb-2">Busca música independiente en Audius para comenzar</p>
                <p className="text-muted-foreground">Usa el buscador de arriba para encontrar y agregar música</p>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {currentSong && (
        <audio
          ref={audioRef}
          src={
            !currentSong.audioUrl || currentSong.audioUrl.includes("/placeholder.mp3")
              ? "/placeholder.mp3?demo=true"
              : currentSong.audioUrl
          }
          onError={(e) => {
            console.log(" Audio element error, using demo audio")
            if (audioRef.current) {
              audioRef.current.src = "/placeholder.mp3?demo=true"
            }
          }}
        />
      )}
      <header className="border-b border-border/50 backdrop-blur-sm bg-background/80 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center music-glow">
                <Music className="w-5 h-5 text-primary-foreground" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                SoundFlow
              </h1>
              <div className="text-xs bg-purple-500/20 text-purple-400 px-2 py-1 rounded-full">Audius Ready</div>
            </div>
            <div className="flex items-center gap-4">
              <Button
                variant={isSearchMode ? "default" : "outline"}
                onClick={toggleSearchMode}
                className={
                  isSearchMode
                    ? "bg-primary text-primary-foreground"
                    : "text-primary border-primary/30 hover:bg-primary/10"
                }
              >
                <Plus className="w-4 h-4 mr-2" />
                {isSearchMode ? "Cerrar búsqueda" : "Agregar canciones"}
              </Button>
              <div className="text-sm text-muted-foreground">
                {playlist.toArray().findIndex((song) => song.id === currentSong?.id) + 1} de {playlist.getSize()}
              </div>
            </div>
          </div>
        </div>
      </header>
      <div className="container mx-auto px-6 py-8">
        {(isSearchMode || searchQuery) && (
          <div className="max-w-2xl mx-auto mb-12">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
              <Input
                type="text"
                placeholder="Buscar en Audius: canciones, artistas, géneros..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 h-14 text-lg bg-card/50 border-border/50 focus:border-primary/50 focus:ring-primary/20"
              />
              {isSearching && (
                <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                  <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                </div>
              )}
            </div>
          </div>
        )}

        {(!isSearchMode || (!searchQuery && searchResults.length === 0)) && (
          <div className="max-w-4xl mx-auto mb-12">
            <Card className="p-8 bg-card/50 backdrop-blur-sm border-border/50">
              <div className="text-center mb-8">
                <div className="w-48 h-48 mx-auto mb-6 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center relative overflow-hidden">
                  {currentSong?.imageUrl ? (
                    <div className="relative w-40 h-40 rounded-full overflow-hidden">
                      <Image
                        src={currentSong.imageUrl || "/placeholder.svg"}
                        alt={`${currentSong.title} artwork`}
                        fill
                        className={`object-cover ${isPlaying ? "vinyl-spin" : ""}`}
                      />
                    </div>
                  ) : (
                    <div
                      className={`w-40 h-40 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center ${isPlaying ? "vinyl-spin" : ""}`}
                    >
                      <Music className="w-16 h-16 text-primary-foreground" />
                    </div>
                  )}
                </div>
                <h2 className="text-3xl font-bold mb-2 text-balance">{currentSong?.title}</h2>
                <p className="text-xl text-muted-foreground mb-2">{currentSong?.artist}</p>
                {currentSong?.genre && <p className="text-sm text-purple-400 mb-2">#{currentSong.genre}</p>}
                <div className="flex items-center justify-center gap-4 mb-6 mt-6">
                  <span className="text-sm text-muted-foreground min-w-[40px]">{formatTime(currentTime)}</span>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-300"
                      style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="text-sm text-muted-foreground min-w-[40px]">{currentSong?.duration}</span>
                </div>
              </div>
              <div className="flex items-center justify-center gap-6">
                <Button
                  variant="ghost"
                  size="lg"
                  onClick={handlePrevious}
                  className="w-14 h-14 rounded-full hover:bg-primary/10 hover:text-primary transition-all duration-300"
                  disabled={playlist.isEmpty()}
                >
                  <SkipBack className="w-6 h-6" />
                </Button>
                <Button
                  onClick={togglePlay}
                  size="lg"
                  className="w-16 h-16 rounded-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 music-glow transition-all duration-300"
                  disabled={playlist.isEmpty()}
                >
                  {isPlaying ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8 ml-1" />}
                </Button>
                <Button
                  variant="ghost"
                  size="lg"
                  onClick={handleNext}
                  className="w-14 h-14 rounded-full hover:bg-primary/10 hover:text-primary transition-all duration-300"
                  disabled={playlist.isEmpty()}
                >
                  <SkipForward className="w-6 h-6" />
                </Button>
              </div>
              {currentSong && (!currentSong.audioUrl || currentSong.audioUrl.includes("/placeholder.mp3")) && (
                <div className="text-center mt-4">
                  <p className="text-sm text-muted-foreground bg-muted/50 px-3 py-2 rounded-full inline-block">
                    🎵 Reproduciendo audio de demostración - Música independiente de Audius
                  </p>
                </div>
              )}
            </Card>
          </div>
        )}

        <div className="max-w-4xl mx-auto">
          {searchQuery && searchResults.length > 0 ? (
            <>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold">Resultados de Audius para "{searchQuery}"</h3>
                <Button
                  variant="outline"
                  onClick={clearSearch}
                  className="text-primary border-primary/30 hover:bg-primary/10 bg-transparent"
                >
                  <Search className="w-4 h-4 mr-2" />
                  Buscar más
                </Button>
              </div>

              {songsWithoutPreview.length > 0 && (
                <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 text-amber-500 mt-0.5">⚠️</div>
                    <div>
                      <h4 className="font-semibold text-amber-500 mb-2">
                        {songsWithoutPreview.length} canción{songsWithoutPreview.length !== 1 ? "es" : ""} sin
                        reproducción disponible
                      </h4>
                      <p className="text-sm text-muted-foreground mb-2">
                        Las siguientes canciones no se pueden reproducir directamente:
                      </p>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        {songsWithoutPreview.slice(0, 3).map((song) => (
                          <li key={song.id} className="flex items-center gap-2">
                            <span className="w-1 h-1 bg-amber-500 rounded-full"></span>
                            <span className="font-medium">{song.title}</span>
                            <span>por {song.artist}</span>
                          </li>
                        ))}
                        {songsWithoutPreview.length > 3 && (
                          <li className="text-amber-500/70">... y {songsWithoutPreview.length - 3} más</li>
                        )}
                      </ul>
                      <p className="text-xs text-muted-foreground mt-2">
                        Puedes agregarlas a tu biblioteca y escuchar audio de demostración.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {searchResults.map((song) => (
                  <Card
                    key={song.id}
                    className="p-4 cursor-pointer transition-all duration-300 hover:bg-card/80 border-border/50 bg-card/30"
                    onClick={() => handleSongSelect(song)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full overflow-hidden bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                          {song.imageUrl ? (
                            <Image
                              src={song.imageUrl || "/placeholder.svg"}
                              alt={`${song.title} artwork`}
                              width={48}
                              height={48}
                              className="object-cover rounded-full"
                            />
                          ) : (
                            <Music className="w-5 h-5 text-primary" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-foreground">{song.title}</h4>
                            {(!song.audioUrl || song.audioUrl.includes("/placeholder.mp3")) && (
                              <span className="text-xs bg-amber-500/20 text-amber-500 px-2 py-0.5 rounded-full">
                                Demo Audio
                              </span>
                            )}
                            {song.genre && (
                              <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full">
                                {song.genre}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">{song.artist}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => handleAddSong(song, e)}
                          className="text-primary hover:text-primary/80"
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                        <div className="text-sm text-muted-foreground">{song.duration}</div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </>
          ) : searchQuery && !isSearching ? (
            <div className="text-center py-12">
              <Music className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <p className="text-xl text-muted-foreground">No se encontraron canciones en Audius</p>
              <p className="text-muted-foreground">Intenta con otros términos de búsqueda</p>
            </div>
          ) : !isSearchMode ? (
            <>
              <h3 className="text-2xl font-bold mb-6">Tu Biblioteca</h3>
              <div className="space-y-2">
                {displayedSongs.map((song) => (
                  <Card
                    key={song.id}
                    className={`p-4 cursor-pointer transition-all duration-300 hover:bg-card/80 border-border/50 group ${
                      currentSong?.id === song.id ? "bg-primary/10 border-primary/30 music-glow" : "bg-card/30"
                    }`}
                    onClick={() => handleSongSelect(song)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full overflow-hidden bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                          {song.imageUrl ? (
                            <Image
                              src={song.imageUrl || "/placeholder.svg"}
                              alt={`${song.title} artwork`}
                              width={48}
                              height={48}
                              className={`object-cover rounded-full ${
                                currentSong?.id === song.id && isPlaying ? "wave-animation" : ""
                              }`}
                            />
                          ) : (
                            <Music className="w-5 h-5 text-primary" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-foreground">{song.title}</h4>
                            {(!song.audioUrl || song.audioUrl.includes("/placeholder.mp3")) && (
                              <span className="text-xs bg-amber-500/20 text-amber-500 px-2 py-0.5 rounded-full">
                                Demo Audio
                              </span>
                            )}
                            {song.genre && (
                              <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full">
                                {song.genre}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">{song.artist}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {currentSong?.id === song.id && (
                          <div className="flex items-center gap-1">
                            {song.prev && <div className="w-2 h-2 bg-muted-foreground/30 rounded-full" />}
                            <div className="w-2 h-2 bg-primary rounded-full" />
                            {song.next && <div className="w-2 h-2 bg-muted-foreground/30 rounded-full" />}
                          </div>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => handleRemoveSong(song.id.toString(), e)}
                          className="text-destructive hover:text-destructive/80 hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                        <div className="text-sm text-muted-foreground">{song.duration}</div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
              {displayedSongs.length === 0 && (
                <div className="text-center py-12">
                  <Music className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-xl text-muted-foreground">No hay canciones en tu biblioteca</p>
                  <p className="text-muted-foreground">Usa el botón "Agregar canciones" para buscar música</p>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-20">
              <Search className="w-24 h-24 text-muted-foreground mx-auto mb-6" />
              <h2 className="text-3xl font-bold mb-4">Buscar música en Audius</h2>
              <p className="text-xl text-muted-foreground mb-2">
                Encuentra música independiente para agregar a tu biblioteca
              </p>
              <p className="text-muted-foreground">Escribe en el buscador de arriba para comenzar</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

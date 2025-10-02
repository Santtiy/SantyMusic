export interface SongNode {
  id: string
  title: string
  artist: string
  duration: string
  audioUrl: string
  imageUrl: string
  genre?: string
  prev: SongNode | null
  next: SongNode | null
}

export class DoublyLinkedList {
  private head: SongNode | null = null
  private tail: SongNode | null = null
  private current: SongNode | null = null
  private size = 0

  // Agregar canción al final de la lista
  append(song: Omit<SongNode, "prev" | "next">): SongNode {
    const newNode: SongNode = {
      ...song,
      prev: null,
      next: null,
    }

    if (!this.head) {
      this.head = newNode
      this.tail = newNode
      this.current = newNode
    } else {
      newNode.prev = this.tail
      if (this.tail) {
        this.tail.next = newNode
      }
      this.tail = newNode
    }

    this.size++
    return newNode
  }

  // Obtener canción actual
  getCurrentSong(): SongNode | null {
    return this.current
  }

  // Ir a la siguiente canción
  next(): SongNode | null {
    if (this.current?.next) {
      this.current = this.current.next
    } else if (this.head) {
      // Volver al inicio si estamos al final
      this.current = this.head
    }
    return this.current
  }

  // Ir a la canción anterior
  previous(): SongNode | null {
    if (this.current?.prev) {
      this.current = this.current.prev
    } else if (this.tail) {
      // Ir al final si estamos al inicio
      this.current = this.tail
    }
    return this.current
  }

  // Establecer canción actual por ID
  setCurrentById(id: string): SongNode | null {
    let node = this.head
    while (node) {
      if (node.id === id) {
        this.current = node
        return node
      }
      node = node.next
    }
    return null
  }

  // Obtener todas las canciones como array
  toArray(): SongNode[] {
    const songs: SongNode[] = []
    let node = this.head
    while (node) {
      songs.push(node)
      node = node.next
    }
    return songs
  }

  // Filtrar canciones por búsqueda
  filter(query: string): SongNode[] {
    const filtered: SongNode[] = []
    let node = this.head
    const lowerQuery = query.toLowerCase()

    while (node) {
      if (
        node.title.toLowerCase().includes(lowerQuery) ||
        node.artist.toLowerCase().includes(lowerQuery)
      ) {
        filtered.push(node)
      }
      node = node.next
    }
    return filtered
  }

  // Obtener el tamaño de la lista
  getSize(): number {
    return this.size
  }

  // Verificar si la lista está vacía
  isEmpty(): boolean {
    return this.size === 0
  }

  // Eliminar canción por ID
  remove(id: string): boolean {
    let node = this.head

    // Buscar el nodo a eliminar
    while (node) {
      if (node.id === id) {
        // Si es el único nodo
        if (this.size === 1) {
          this.head = null
          this.tail = null
          this.current = null
        } else {
          // Actualizar enlaces
          if (node.prev) {
            node.prev.next = node.next
          } else {
            // Es el primer nodo
            this.head = node.next
          }

          if (node.next) {
            node.next.prev = node.prev
          } else {
            // Es el último nodo
            this.tail = node.prev
          }

          // Si eliminamos la canción actual, mover a la siguiente o anterior
          if (this.current === node) {
            this.current = node.next || node.prev || null
          }
        }

        this.size--
        return true
      }
      node = node.next
    }
    return false
  }
}

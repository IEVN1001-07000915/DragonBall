import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';
import { CharacterCard } from './components/character-card/character-card';
import { CharacterDetail } from './components/character-detail/character-detail';
import { Character } from './models/character.model';
import { DragonBallService } from './services/dragonball.service';

const PAGE_SIZE = 12;
const FAVORITES_KEY = 'dragonball-favorites';

/** Minúsculas y sin acentos, para comparar sin importar cómo se escriba. */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** Distancia de Levenshtein: número de cambios para convertir a en b. */
function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}

function loadFavorites(): number[] {
  try {
    return JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? '[]');
  } catch {
    return [];
  }
}

@Component({
  selector: 'app-root',
  imports: [CharacterCard, CharacterDetail],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly api = inject(DragonBallService);
  private readonly swUpdate = inject(SwUpdate);

  /** Todos los personajes (la API tiene ~58, se piden una sola vez). */
  private readonly allCharacters = signal<Character[]>([]);
  selected = signal<Character | null>(null);
  loading = signal(false);
  error = signal('');
  page = signal(1);
  searchTerm = signal('');
  race = signal('');
  affiliation = signal('');
  onlyFavorites = signal(false);
  favorites = signal<number[]>(loadFavorites());
  online = signal(navigator.onLine);
  updateAvailable = signal(false);

  readonly skeletons = Array.from({ length: PAGE_SIZE });

  races = computed(() => this.unique((c) => c.race));
  affiliations = computed(() => this.unique((c) => c.affiliation));

  /** Resultados: filtros + coincidencia exacta/parcial; si no hay, aproximada. */
  filtered = computed<Character[]>(() => {
    const favs = this.favorites();
    const pool = this.allCharacters().filter(
      (c) =>
        (!this.race() || c.race === this.race()) &&
        (!this.affiliation() || c.affiliation === this.affiliation()) &&
        (!this.onlyFavorites() || favs.includes(c.id)),
    );
    const term = normalize(this.searchTerm());
    if (!term) return pool;

    const matches = pool
      .map((c) => ({ c, name: normalize(c.name) }))
      .filter((x) => x.name.includes(term))
      .sort((a, b) => Number(!a.name.startsWith(term)) - Number(!b.name.startsWith(term)))
      .map((x) => x.c);
    if (matches.length) return matches;

    // Sin coincidencias: tolerar errores de escritura (ej. "magin boo" -> "Majin Buu").
    const maxErrors = term.length <= 4 ? 1 : 2;
    return pool
      .map((c) => {
        const name = normalize(c.name);
        const best = Math.min(distance(term, name), ...name.split(' ').map((w) => distance(term, w)));
        return { c, best };
      })
      .filter((x) => x.best <= maxErrors)
      .sort((a, b) => a.best - b.best)
      .map((x) => x.c);
  });

  totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));
  visible = computed(() => this.filtered().slice((this.page() - 1) * PAGE_SIZE, this.page() * PAGE_SIZE));
  hasFilters = computed(() => !!(this.searchTerm() || this.race() || this.affiliation() || this.onlyFavorites()));

  ngOnInit(): void {
    this.load();

    // Aviso de conexión.
    window.addEventListener('online', () => this.online.set(true));
    window.addEventListener('offline', () => this.online.set(false));

    // Aviso de nueva versión de la app (solo activo con Service Worker en producción).
    if (this.swUpdate.isEnabled) {
      this.swUpdate.versionUpdates
        .pipe(filter((e) => e.type === 'VERSION_READY'))
        .subscribe(() => this.updateAvailable.set(true));
      this.swUpdate.checkForUpdate().catch(() => {});
    }
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.getCharacters(1, 100).subscribe({
      next: (res) => {
        this.allCharacters.set(res.items);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No se pudo obtener la información. Verifica tu conexión a Internet.');
        this.loading.set(false);
      },
    });
  }

  private unique(pick: (c: Character) => string): string[] {
    return [...new Set(this.allCharacters().map(pick).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  }

  /** Se ejecuta en cada letra escrita: filtra al instante. */
  onSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
    this.page.set(1);
  }

  setRace(event: Event): void {
    this.race.set((event.target as HTMLSelectElement).value);
    this.page.set(1);
  }

  setAffiliation(event: Event): void {
    this.affiliation.set((event.target as HTMLSelectElement).value);
    this.page.set(1);
  }

  toggleOnlyFavorites(): void {
    this.onlyFavorites.update((v) => !v);
    this.page.set(1);
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.race.set('');
    this.affiliation.set('');
    this.onlyFavorites.set(false);
    this.page.set(1);
  }

  toggleFavorite(c: Character): void {
    this.favorites.update((list) => (list.includes(c.id) ? list.filter((id) => id !== c.id) : [...list, c.id]));
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(this.favorites()));
    } catch {
      /* almacenamiento no disponible: se mantiene solo en memoria */
    }
  }

  isFavorite(c: Character): boolean {
    return this.favorites().includes(c.id);
  }

  goHome(event: Event): void {
    event.preventDefault();
    this.clearFilters();
    this.selected.set(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  goTo(delta: number): void {
    this.page.update((p) => p + delta);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  reloadApp(): void {
    this.swUpdate.activateUpdate().then(() => document.location.reload());
  }

  openDetail(c: Character): void {
    // El listado no incluye transformaciones ni planeta: se consulta el detalle.
    this.selected.set(c);
    this.api.getCharacter(c.id).subscribe({
      next: (full) => this.selected.set(full),
      error: () => {},
    });
  }
}

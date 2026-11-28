import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Character, CharactersResponse } from '../models/character.model';

@Injectable({ providedIn: 'root' })
export class DragonBallService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'https://dragonball-api.com/api/characters';

  /**
   * Sin filtro la API responde { items, meta } (paginado).
   * Con el filtro "name" responde un arreglo simple de personajes,
   * por eso se normalizan ambos formatos a CharactersResponse.
   */
  getCharacters(page = 1, limit = 12, name = ''): Observable<CharactersResponse> {
    const term = name.trim();
    let params = new HttpParams();
    if (term) {
      params = params.set('name', term);
    } else {
      params = params.set('page', page).set('limit', limit);
    }
    return this.http.get<CharactersResponse | Character[]>(this.baseUrl, { params }).pipe(
      map((res) =>
        Array.isArray(res)
          ? {
              items: res,
              meta: {
                totalItems: res.length,
                itemCount: res.length,
                itemsPerPage: res.length,
                totalPages: 1,
                currentPage: 1,
              },
            }
          : res,
      ),
    );
  }

  getCharacter(id: number): Observable<Character> {
    return this.http.get<Character>(`${this.baseUrl}/${id}`);
  }
}

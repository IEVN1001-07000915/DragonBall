import { Component, input, output } from '@angular/core';
import { Character } from '../../models/character.model';

@Component({
  selector: 'app-character-card',
  templateUrl: './character-card.html',
  styleUrl: './character-card.css',
})
export class CharacterCard {
  character = input.required<Character>();
  favorite = input(false);
  selected = output<Character>();
  favoriteToggled = output<Character>();

  toggleFavorite(event: Event): void {
    event.stopPropagation(); // no abrir el detalle al pulsar la estrella
    this.favoriteToggled.emit(this.character());
  }
}

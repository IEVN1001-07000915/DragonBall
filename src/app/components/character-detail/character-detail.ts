import { Component, input, output } from '@angular/core';
import { Character } from '../../models/character.model';

@Component({
  selector: 'app-character-detail',
  templateUrl: './character-detail.html',
  styleUrl: './character-detail.css',
})
export class CharacterDetail {
  character = input.required<Character>();
  closed = output<void>();
}

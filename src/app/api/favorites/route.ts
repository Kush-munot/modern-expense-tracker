import { promises as fs } from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import type { TransactionTemplate } from '../../../utils/templates';
import { dedupeTemplates } from '../../../utils/templates';

const favoritesFilePath = path.join(process.cwd(), 'src', 'data', 'persistent-favorites.json');

async function readFavoritesFile(): Promise<TransactionTemplate[]> {
  try {
    const content = await fs.readFile(favoritesFilePath, 'utf-8');
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? (parsed as TransactionTemplate[]) : [];
  } catch (error) {
    const fileMissing = error instanceof Error && 'code' in error && error.code === 'ENOENT';
    if (fileMissing) {
      return [];
    }
    throw error;
  }
}

async function writeFavoritesFile(templates: TransactionTemplate[]) {
  await fs.writeFile(favoritesFilePath, `${JSON.stringify(templates, null, 2)}\n`, 'utf-8');
}

export async function GET() {
  const favorites = await readFavoritesFile();
  return NextResponse.json(favorites);
}

export async function POST(request: Request) {
  const template = (await request.json()) as TransactionTemplate;
  const current = await readFavoritesFile();
  const next = dedupeTemplates([{ ...template, isFavorite: true }, ...current]);

  await writeFavoritesFile(next);
  return NextResponse.json(next);
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ message: 'Template id is required' }, { status: 400 });
  }

  const current = await readFavoritesFile();
  const next = current.filter((template) => template.id !== id);

  await writeFavoritesFile(next);
  return NextResponse.json(next);
}

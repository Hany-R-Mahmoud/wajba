import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {PublicRecipePage} from '../src/components/PublicRecipePage';
import {INITIAL_RECIPES} from '../src/data/recipes';
import {UNSPECIFIED_UNIT} from '../src/utils/quantity';

const recipe = (id: string) => {
  const found = INITIAL_RECIPES.find((r) => r.id === id);
  assert.ok(found, id);
  return found;
};

test('reviewed recipe quantities retain source-serving units and unsupported values stay unspecified', () => {
  const expected = {
    'gulf-kabsa': [['kb3-tom', 3, 'pcs'], ['kb3-paste', 2, 'tbsp'], ['kb3-onion', 2, 'pcs'], ['kb4-cardamom', 5, 'pods'], ['kb4-clove', 4, 'pcs']],
    'maghreb-couscous-lamb': [['cs3-squash', 300, 'g'], ['cs3-turnips', 2, 'pcs'], ['cs3-chickpeas', 200, 'g'], ['cs5-oil', 3, 'tbsp'], ['cs6', 2, 'pcs']],
    'maghreb-moroccan-harira': [['mmh7', 1, 'pcs']],
  } as const;
  for (const [recipeId, rows] of Object.entries(expected)) {
    const record = recipe(recipeId);
    assert.equal(record.servings, 6);
    for (const [ingredientId, amount, unit] of rows) {
      const row = record.ingredients.find((ingredient) => ingredient.id === ingredientId);
      assert.ok(row, ingredientId);
      assert.deepEqual([row.amount, row.unitEn], [amount, unit], ingredientId);
    }
  }
  const dryChickpeas = recipe('maghreb-couscous-lamb').ingredients.find((i) => i.id === 'cs3-chickpeas');
  assert.match(dryChickpeas?.nameEn ?? '', /before soaking/);
  const veggieCouscous = recipe('maghreb-couscous-seven-vegetables');
  const turnips = veggieCouscous.ingredients.find((i) => i.id === 'mcsv4-turnips');
  assert.equal(veggieCouscous.servings, 8);
  assert.deepEqual([turnips?.amount, turnips?.unitEn], [3, 'pcs']);
  for (const [recipeId, ids] of [
    ['maghreb-couscous-seven-vegetables', ['mcsv6-onion', 'mcsv7-oil']],
  ] as const) {
    for (const id of ids) {
      const row = recipe(recipeId).ingredients.find((i) => i.id === id);
      assert.ok(row, id);
      assert.deepEqual([row.amount, row.unitEn], [0, UNSPECIFIED_UNIT]);
    }
  }
});

test('recipe page shows the actual missing count in Arabic and English without warning on complete recipes', () => {
  const page = (id: string, language: 'ar' | 'en') =>
    renderToStaticMarkup(React.createElement(PublicRecipePage, {recipe: recipe(id), language}));
  assert.match(page('egypt-koshary', 'ar'), /عدد المقادير غير المحددة ٨/);
  assert.match(page('egypt-koshary', 'en'), /8 quantities are not specified/);
  assert.match(page('gulf-kabsa', 'ar'), /عدد المقادير غير المحددة ٦/);
  assert.doesNotMatch(page('egypt-fatteh', 'ar'), /recipe-quantity-notice/);
  assert.doesNotMatch(page('egypt-fatteh', 'en'), /recipe-quantity-notice/);
});

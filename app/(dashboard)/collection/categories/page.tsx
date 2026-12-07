import { redirect } from 'next/navigation';

/** Building charges use the expense categories (the backend has no separate collection categories). */
export default function CollectionCategoriesPage() {
  redirect('/expense/categories');
}

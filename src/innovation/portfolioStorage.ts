import { updateLocalStorage } from '../utils/coordinatedLocalStorage'

export const portfolioStorageKey = 'meanstat-innovation-portfolio-v1'

export {
  queueLocalWrite as queuePortfolioWrite,
  runLocalOperation as runPortfolioOperation,
} from '../utils/coordinatedLocalStorage'

export async function updatePortfolioStorage<T>(
  update: (previous: string | null) => { next: string; result: T },
): Promise<{ previous: string | null; next: string; result: T }> {
  return updateLocalStorage(portfolioStorageKey, update)
}

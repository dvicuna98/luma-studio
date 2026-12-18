import { usePage } from '@inertiajs/react';
import type { SharedProps } from '@/types';

/**
 * Whether the studio has accounts. Without them it is open: anyone works in a corner of their own,
 * nothing is sent for review, and a pack leaves as a `.luma` file.
 */
export function useAccounts(): boolean {
    return usePage<SharedProps>().props.accounts;
}

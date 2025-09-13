"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Input } from '@/components/ui/input';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Search, Users, Building, Book, Loader2 } from 'lucide-react';
import type { Faculty, Room, Batch, Subject } from '@/lib/types';
import { debounce } from 'lodash';

type SearchResult = (Faculty | Room | Batch | Subject) & { type: 'Faculties' | 'Rooms' | 'Batches' | 'Subjects' };

interface GlobalSearchProps {
    onResultClick: (itemType: 'Faculties' | 'Rooms' | 'Batches' | 'Subjects', itemId: string) => void;
}

const collectionMap = {
    'Faculties': 'faculties',
    'Rooms': 'rooms',
    'Batches': 'batches',
    'Subjects': 'subjects',
};

const iconMap = {
    'Faculties': <Users className="mr-2 h-4 w-4" />,
    'Rooms': <Building className="mr-2 h-4 w-4" />,
    'Batches': <Users className="mr-2 h-4 w-4" />,
    'Subjects': <Book className="mr-2 h-4 w-4" />,
};

export function GlobalSearch({ onResultClick }: GlobalSearchProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [results, setResults] = useState<SearchResult[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isPopoverOpen, setIsPopoverOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const performSearch = async (query: string) => {
        if (query.length < 2) {
            setResults([]);
            return;
        }
        setIsLoading(true);

        const allResults: SearchResult[] = [];

        for (const [type, collectionName] of Object.entries(collectionMap)) {
            const querySnapshot = await getDocs(collection(db, collectionName));
            querySnapshot.forEach((doc) => {
                const data = doc.data();
                if (data.name && data.name.toLowerCase().includes(query.toLowerCase())) {
                    allResults.push({
                        id: doc.id,
                        ...data,
                        type: type as keyof typeof collectionMap,
                    } as SearchResult);
                }
            });
        }

        setResults(allResults);
        setIsLoading(false);
    };
    
    const debouncedSearch = useCallback(debounce(performSearch, 300), []);

    useEffect(() => {
        debouncedSearch(searchTerm);
        return () => {
            debouncedSearch.cancel();
        };
    }, [searchTerm, debouncedSearch]);

    const handleSelectResult = (result: SearchResult) => {
        onResultClick(result.type, result.id);
        setSearchTerm('');
        setResults([]);
        setIsPopoverOpen(false);
    }

    const groupedResults = results.reduce((acc, result) => {
        if (!acc[result.type]) {
            acc[result.type] = [];
        }
        acc[result.type].push(result);
        return acc;
    }, {} as Record<string, SearchResult[]>);

    return (
        <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
            <PopoverTrigger asChild>
                <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        ref={inputRef}
                        value={searchTerm}
                        onFocus={() => setIsPopoverOpen(true)}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search everywhere..."
                        className="pl-8 sm:w-[300px] md:w-[200px] lg:w-[300px] bg-background/50 rounded-lg"
                    />
                </div>
            </PopoverTrigger>
            <PopoverContent className="w-[300px] p-0" align="start">
                <Command>
                    <CommandList>
                        {isLoading ? (
                            <div className="p-4 flex items-center justify-center">
                                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                            </div>
                        ) : results.length === 0 && searchTerm.length > 1 ? (
                            <CommandEmpty>No results found.</CommandEmpty>
                        ) : (
                            Object.entries(groupedResults).map(([type, items]) => (
                                <CommandGroup key={type} heading={<span className="text-xs text-muted-foreground font-medium">{type}</span>}>
                                    {items.map((item) => (
                                        <CommandItem
                                            key={item.id}
                                            onSelect={() => handleSelectResult(item)}
                                            value={item.name}
                                        >
                                            {iconMap[item.type as keyof typeof iconMap]}
                                            <span>{item.name}</span>
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            ))
                        )}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}

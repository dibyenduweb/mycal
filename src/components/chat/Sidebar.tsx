'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  MessageCircle,
  Search,
  UserPlus,
  Users,
  LogOut,
  ChevronLeft,
} from 'lucide-react';
import { useAuthStore, useChatStore } from '@/store';
import { subscribeToAllUsers } from '@/lib/firestore';
import { formatTime, getChatName, getChatPhoto, getInitials } from '@/lib/utils-chat';
import type { Chat, UserProfile } from '@/types';

interface SidebarProps {
  onOpenChat: (userId: string) => void;
  onSignOut: () => void;
}

export default function Sidebar({ onOpenChat, onSignOut }: SidebarProps) {
  const { user } = useAuthStore();
  const { chats, activeChatId, unreadCounts, searchQuery, setActiveChatId, setAllUsers, setSearchQuery, allUsers } =
    useChatStore();

  const [showSearch, setShowSearch] = useState(false);
  const [showUsersList, setShowUsersList] = useState(false);

  // Subscribe to all users
  useEffect(() => {
    const unsub = subscribeToAllUsers((users) => {
      setAllUsers(users);
    });
    return () => unsub();
  }, [setAllUsers]);

  // Filtered chats
  const filteredChats = useMemo(() => {
    if (!searchQuery.trim()) return chats;
    const q = searchQuery.toLowerCase();
    return chats.filter((chat) => {
      const name = getChatName(chat, user?.uid || '').toLowerCase();
      return name.includes(q);
    });
  }, [chats, searchQuery, user]);

  // Filtered users for the users list (excluding current user, and filter by search)
  const filteredUsers = useMemo(() => {
    let users = allUsers.filter((u) => u.uid !== user?.uid);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      users = users.filter(
        (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    }
    return users;
  }, [allUsers, user, searchQuery]);

  const handleChatClick = (chatId: string) => {
    setActiveChatId(chatId);
    // On mobile, hide search and users list
    setShowSearch(false);
    setShowUsersList(false);
    setSearchQuery('');
  };

  const handleUserClick = (userId: string) => {
    onOpenChat(userId);
    setShowUsersList(false);
    setSearchQuery('');
  };

  const truncate = (text: string, maxLen: number) => {
    if (text.length <= maxLen) return text;
    return text.slice(0, maxLen) + '...';
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/30">
            <MessageCircle className="h-5 w-5 text-white" />
          </div>
          <h1 className="text-lg font-bold text-white tracking-tight">ConnectX</h1>
        </div>

        <div className="flex items-center gap-1">
          {/* User dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-full text-white hover:bg-white/10"
              >
                <Avatar className="h-8 w-8 ring-2 ring-emerald-500/50">
                  <AvatarImage src={user?.photoURL || undefined} alt={user?.name} className="object-cover" />
                  <AvatarFallback className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white text-xs font-semibold">
                    {getInitials(user?.name || '?')}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-2 py-1.5">
                <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer" onClick={onSignOut}>
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Search & New Chat buttons */}
      <div className="flex items-center gap-1 px-3 pb-2 shrink-0">
        <Button
          variant="ghost"
          size="icon"
          className={`h-9 w-9 rounded-full ${showSearch ? 'bg-white/10 text-white' : 'text-white/60 hover:text-white hover:bg-white/10'}`}
          onClick={() => {
            setShowSearch(!showSearch);
            setShowUsersList(false);
            if (showSearch) setSearchQuery('');
          }}
        >
          <Search className="h-4.5 w-4.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className={`h-9 w-9 rounded-full ${showUsersList ? 'bg-white/10 text-white' : 'text-white/60 hover:text-white hover:bg-white/10'}`}
          onClick={() => {
            setShowUsersList(!showUsersList);
            setShowSearch(false);
            setSearchQuery('');
          }}
        >
          <UserPlus className="h-4.5 w-4.5" />
        </Button>
      </div>

      {/* Search bar */}
      <AnimatePresence>
        {showSearch && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden shrink-0"
          >
            <div className="px-3 pb-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 bg-zinc-900 border-zinc-800 text-white placeholder:text-gray-500 text-sm focus:border-emerald-500 focus:ring-emerald-500/20"
                  autoFocus
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Separator className="bg-zinc-800/50" />

      {/* Tab indicator */}
      <div className="flex items-center px-4 py-2 shrink-0">
        {showUsersList ? (
          <div className="flex items-center gap-2 text-emerald-400">
            <Users className="h-4 w-4" />
            <span className="text-sm font-medium">All Users</span>
            <span className="text-xs text-gray-500">({filteredUsers.length})</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-emerald-400">
            <MessageCircle className="h-4 w-4" />
            <span className="text-sm font-medium">Chats</span>
            <span className="text-xs text-gray-500">({filteredChats.length})</span>
          </div>
        )}
      </div>

      {/* List */}
      <ScrollArea className="flex-1 h-full">
        {showUsersList ? (
          /* All Users List */
          <div className="pb-4">
            {filteredUsers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4">
                <Users className="h-10 w-10 text-zinc-700 mb-3" />
                <p className="text-sm text-gray-500 text-center">
                  {searchQuery ? 'No users found' : 'No other users yet'}
                </p>
              </div>
            ) : (
              filteredUsers.map((u) => (
                <motion.button
                  key={u.uid}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleUserClick(u.uid)}
                  className="flex items-center gap-3 w-full px-3 py-2.5 hover:bg-white/5 transition-colors text-left"
                >
                  <div className="relative">
                    <Avatar className="h-12 w-12 ring-1 ring-white/10">
                      <AvatarImage src={u.photoURL || undefined} alt={u.name} className="object-cover" />
                      <AvatarFallback className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white text-sm font-semibold">
                        {getInitials(u.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span
                      className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-zinc-950 ${
                        u.online ? 'bg-emerald-500' : 'bg-gray-500'
                      }`}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{u.name}</p>
                    <p className="text-xs text-gray-500 truncate">{u.email}</p>
                  </div>
                  <div className="shrink-0">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-xs font-medium text-emerald-400 hover:bg-emerald-500/30 transition-colors">
                      Chat
                    </span>
                  </div>
                </motion.button>
              ))
            )}
          </div>
        ) : (
          /* Chat List */
          <div className="pb-4">
            {filteredChats.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4">
                <MessageCircle className="h-10 w-10 text-zinc-700 mb-3" />
                <p className="text-sm text-gray-500 text-center">
                  {searchQuery ? 'No chats found' : 'No conversations yet'}
                </p>
                <p className="text-xs text-gray-600 mt-1 text-center">
                  {searchQuery ? 'Try a different search' : 'Start a new chat to get started'}
                </p>
              </div>
            ) : (
              filteredChats.map((chat) => {
                const chatName = getChatName(chat, user?.uid || '');
                const chatPhoto = getChatPhoto(chat, user?.uid || '');
                const isActive = activeChatId === chat.id;
                const unread = unreadCounts[chat.id] || 0;
                const otherUserId = chat.participants.find((p) => p !== user?.uid);
                const otherUserOnline = otherUserId ? chat.participantDetails[otherUserId]?.online : false;

                return (
                  <motion.button
                    key={chat.id}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleChatClick(chat.id)}
                    className={`flex items-center gap-3 w-full px-3 py-2.5 transition-colors text-left ${
                      isActive
                        ? 'bg-emerald-500/10 border-l-2 border-emerald-500'
                        : 'hover:bg-white/5'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <Avatar className="h-12 w-12 ring-1 ring-white/10">
                        <AvatarImage src={chatPhoto || undefined} alt={chatName} className="object-cover" />
                        <AvatarFallback className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white text-sm font-semibold">
                          {getInitials(chatName)}
                        </AvatarFallback>
                      </Avatar>
                      <span
                        className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-zinc-950 ${
                          otherUserOnline ? 'bg-emerald-500' : 'bg-gray-500'
                        }`}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className={`text-sm truncate ${unread > 0 ? 'font-semibold text-white' : 'font-medium text-gray-300'}`}>
                          {chatName}
                        </p>
                        {chat.lastMessage && (
                          <span className={`text-[11px] shrink-0 ml-2 ${unread > 0 ? 'text-emerald-400' : 'text-gray-500'}`}>
                            {formatTime(chat.lastMessage.timestamp)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <p className={`text-xs truncate ${unread > 0 ? 'text-gray-300' : 'text-gray-500'}`}>
                          {chat.lastMessage
                            ? truncate(chat.lastMessage.text, 45)
                            : 'No messages yet'}
                        </p>
                        {unread > 0 && (
                          <Badge className="ml-2 shrink-0 h-5 min-w-5 flex items-center justify-center rounded-full bg-emerald-500 text-white text-[10px] font-bold px-1.5 border-0">
                            {unread > 99 ? '99+' : unread}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </motion.button>
                );
              })
            )}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

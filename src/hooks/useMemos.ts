'use client'

import { useState, useEffect, useCallback, useMemo, useTransition } from 'react'
import { Memo, MemoFormData } from '@/types/memo'
import {
  getMemos as getMemosFn,
  createMemo as createMemoFn,
  updateMemo as updateMemoFn,
  deleteMemo as deleteMemoFn,
  clearAllMemos as clearAllMemosFn,
  seedSampleData,
} from '@/app/actions/memos'

export const useMemos = () => {
  const [memos, setMemos] = useState<Memo[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [isPending, startTransition] = useTransition()

  // 메모 로드
  useEffect(() => {
    const loadMemos = async () => {
      setLoading(true)
      try {
        // 샘플 데이터 시딩 (기존 데이터가 없을 때만)
        await seedSampleData()
        const loadedMemos = await getMemosFn()
        setMemos(loadedMemos)
      } catch (error) {
        console.error('Failed to load memos:', error)
      } finally {
        setLoading(false)
      }
    }

    loadMemos()
  }, [])

  // 메모 생성
  const createMemo = useCallback(
    async (formData: MemoFormData): Promise<Memo | null> => {
      try {
        const newMemo = await createMemoFn(formData)
        startTransition(() => {
          setMemos(prev => [newMemo, ...prev])
        })
        return newMemo
      } catch (error) {
        console.error('Failed to create memo:', error)
        return null
      }
    },
    []
  )

  // 메모 업데이트
  const updateMemo = useCallback(
    async (id: string, formData: MemoFormData): Promise<boolean> => {
      try {
        const updatedMemo = await updateMemoFn(id, formData)
        startTransition(() => {
          setMemos(prev =>
            prev.map(memo => (memo.id === id ? updatedMemo : memo))
          )
        })
        return true
      } catch (error) {
        console.error('Failed to update memo:', error)
        return false
      }
    },
    []
  )

  // 메모 삭제
  const deleteMemo = useCallback(async (id: string): Promise<boolean> => {
    try {
      await deleteMemoFn(id)
      startTransition(() => {
        setMemos(prev => prev.filter(memo => memo.id !== id))
      })
      return true
    } catch (error) {
      console.error('Failed to delete memo:', error)
      return false
    }
  }, [])

  // 메모 검색
  const searchMemos = useCallback((query: string): void => {
    setSearchQuery(query)
  }, [])

  // 카테고리 필터링
  const filterByCategory = useCallback((category: string): void => {
    setSelectedCategory(category)
  }, [])

  // 특정 메모 가져오기
  const getMemoById = useCallback(
    (id: string): Memo | undefined => {
      return memos.find(memo => memo.id === id)
    },
    [memos]
  )

  // 필터링된 메모 목록
  const filteredMemos = useMemo(() => {
    let filtered = memos

    // 카테고리 필터링
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(memo => memo.category === selectedCategory)
    }

    // 검색 필터링
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        memo =>
          memo.title.toLowerCase().includes(query) ||
          memo.content.toLowerCase().includes(query) ||
          memo.tags.some(tag => tag.toLowerCase().includes(query))
      )
    }

    return filtered
  }, [memos, selectedCategory, searchQuery])

  // 모든 메모 삭제
  const clearAllMemos = useCallback(async (): Promise<boolean> => {
    try {
      await clearAllMemosFn()
      startTransition(() => {
        setMemos([])
        setSearchQuery('')
        setSelectedCategory('all')
      })
      return true
    } catch (error) {
      console.error('Failed to clear memos:', error)
      return false
    }
  }, [])

  // 메모 새로고침
  const refreshMemos = useCallback(async (): Promise<void> => {
    try {
      const loadedMemos = await getMemosFn()
      startTransition(() => {
        setMemos(loadedMemos)
      })
    } catch (error) {
      console.error('Failed to refresh memos:', error)
    }
  }, [])

  // 통계 정보
  const stats = useMemo(() => {
    const totalMemos = memos.length
    const categoryCounts = memos.reduce(
      (acc, memo) => {
        acc[memo.category] = (acc[memo.category] || 0) + 1
        return acc
      },
      {} as Record<string, number>
    )

    return {
      total: totalMemos,
      byCategory: categoryCounts,
      filtered: filteredMemos.length,
    }
  }, [memos, filteredMemos])

  return {
    // 상태
    memos: filteredMemos,
    allMemos: memos,
    loading: loading || isPending,
    searchQuery,
    selectedCategory,
    stats,

    // 메모 CRUD
    createMemo,
    updateMemo,
    deleteMemo,
    getMemoById,

    // 필터링 & 검색
    searchMemos,
    filterByCategory,

    // 유틸리티
    clearAllMemos,
    refreshMemos,
  }
}

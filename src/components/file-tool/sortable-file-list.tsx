"use client";

import {
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  GripVerticalIcon,
  XIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/files";
import { cn } from "@/lib/utils";

import { FilePreview } from "./file-preview";
import type { FileItem } from "./types";

interface SortableFileListProps {
  items: readonly FileItem[];
  preview: "image" | "icon";
  disabled?: boolean;
  onMove: (from: number, to: number) => void;
  onRemove: (id: string) => void;
}

/**
 * The chosen files, in the order they will be processed. Reorder by dragging
 * the handle (mouse; touch after a short press, so scrolling still works;
 * keyboard: Space, arrows, Space) or with the up/down buttons, which are the
 * dependable option on phones and for screen readers.
 */
export function SortableFileList({
  items,
  preview,
  disabled,
  onMove,
  onRemove,
}: SortableFileListProps) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const nameOf = (id: string | number) =>
    items.find((item) => item.id === id)?.file.name ?? "file";
  const positionOf = (id: string | number) =>
    items.findIndex((item) => item.id === id) + 1;

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    onMove(positionOf(active.id) - 1, positionOf(over.id) - 1);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            "To reorder, press Space or Enter to pick up, use the arrow keys to move, then press Space or Enter to drop. Press Escape to cancel.",
        },
        announcements: {
          onDragStart: ({ active }) =>
            `Picked up ${nameOf(active.id)}, position ${positionOf(active.id)} of ${items.length}.`,
          onDragOver: ({ active, over }) =>
            over
              ? `${nameOf(active.id)} is over position ${positionOf(over.id)} of ${items.length}.`
              : `${nameOf(active.id)} is no longer over the list.`,
          onDragEnd: ({ active, over }) =>
            over
              ? `Dropped ${nameOf(active.id)} at position ${positionOf(over.id)} of ${items.length}.`
              : `Dropped ${nameOf(active.id)}.`,
          onDragCancel: ({ active }) =>
            `Cancelled. ${nameOf(active.id)} is back at position ${positionOf(active.id)}.`,
        },
      }}
    >
      <SortableContext
        items={items.map((item) => item.id)}
        strategy={verticalListSortingStrategy}
        disabled={disabled}
      >
        <ol aria-label="Files, in order" className="flex flex-col gap-2">
          {items.map((item, index) => (
            <SortableFile
              key={item.id}
              item={item}
              position={index + 1}
              count={items.length}
              preview={preview}
              disabled={disabled}
              onMoveUp={() => onMove(index, index - 1)}
              onMoveDown={() => onMove(index, index + 1)}
              onRemove={() => onRemove(item.id)}
            />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

interface SortableFileProps {
  item: FileItem;
  position: number;
  count: number;
  preview: "image" | "icon";
  disabled?: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
}

function SortableFile({
  item,
  position,
  count,
  preview,
  disabled,
  onMoveUp,
  onMoveDown,
  onRemove,
}: SortableFileProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled });
  const { name, size } = item.file;

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
      }}
      className={cn(
        "flex items-center gap-2 rounded-lg border bg-background p-2 sm:gap-3",
        isDragging && "relative z-10 shadow-lg",
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        aria-label={`Reorder ${name}`}
        disabled={disabled}
        className="flex h-10 w-6 shrink-0 cursor-grab touch-manipulation items-center justify-center rounded text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing disabled:cursor-not-allowed"
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon aria-hidden="true" className="size-4" />
      </button>
      <span
        aria-hidden="true"
        className="w-5 shrink-0 text-right text-sm text-muted-foreground tabular-nums"
      >
        {position}
      </span>
      <FilePreview file={item.file} kind={preview} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium" title={name}>
          {name}
        </span>
        <span className="text-xs text-muted-foreground">
          {formatBytes(size)}
        </span>
      </span>
      <span className="flex shrink-0 items-center">
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label={`Move ${name} up`}
          disabled={disabled || position === 1}
          onClick={onMoveUp}
        >
          <ArrowUpIcon />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label={`Move ${name} down`}
          disabled={disabled || position === count}
          onClick={onMoveDown}
        >
          <ArrowDownIcon />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label={`Remove ${name}`}
          disabled={disabled}
          onClick={onRemove}
        >
          <XIcon />
        </Button>
      </span>
    </li>
  );
}

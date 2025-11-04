/**
 * Mobile Process List Component
 * Optimized process list with virtual scrolling and touch-friendly interactions
 */

import React, { useMemo, useState } from 'react';
import styled from 'styled-components';
import { media, spacing } from '../../../styles/responsive';
import { ThemeConfig } from '../../../styles/themes';
import {
  MobileList,
  ScrollableContainer,
} from '../../common/ScrollableContainer';
import { useTheme } from '../../themes/ThemeProvider';

/**
 * Process Data Interface
 */
export interface ProcessData {
  pid: number;
  name: string;
  cpuUsage: number;
  memoryUsage: number;
  memoryPercentage: number;
  diskUsage: {
    readBytes: number;
    writeBytes: number;
    readBytesPerSec: number;
    writeBytesPerSec: number;
  };
  startTime: number;
  status: 'Running' | 'Sleeping' | 'Stopped' | 'Zombie';
  parentPid?: number;
  threadCount?: number;
  commandLine?: string;
}

/**
 * Mobile Process List Props
 */
interface MobileProcessListProps {
  processes: ProcessData[];
  isLoading?: boolean;
  className?: string;
  onProcessSelect?: (process: ProcessData) => void;
  enableVirtualScrolling?: boolean;
  maxHeight?: string;
  sortBy?: 'cpu' | 'memory' | 'name' | 'pid';
  sortOrder?: 'asc' | 'desc';
  onSortChange?: (sortBy: string, sortOrder: 'asc' | 'desc') => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

/**
 * Process List Container
 */
const ProcessListContainer = styled.div<{ theme: ThemeConfig }>`
  position: relative;
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid ${props => props.theme.colors.secondary};
  backdrop-filter: blur(1px);
  display: flex;
  flex-direction: column;
  height: 100%;

  /* CRT effects */
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(
      transparent 50%,
      ${props => props.theme.colors.scanline} 50%
    );
    background-size: 100% 4px;
    pointer-events: none;
    opacity: ${props => props.theme.effects.scanlineOpacity};
    z-index: 1;
  }
`;

/**
 * Process List Header
 */
const ProcessListHeader = styled.div<{ theme: ThemeConfig }>`
  padding: ${spacing.mobile.md};
  border-bottom: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.8);
  position: relative;
  z-index: 2;

  ${media.tablet} {
    padding: ${spacing.tablet.md};
  }

  ${media.desktop} {
    padding: ${spacing.desktop.lg};
  }
`;

/**
 * Search Input
 */
const SearchInput = styled.input<{ theme: ThemeConfig }>`
  width: 100%;
  padding: ${spacing.mobile.sm};
  background: rgba(0, 0, 0, 0.8);
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  margin-bottom: ${spacing.mobile.sm};

  &::placeholder {
    color: ${props => props.theme.colors.secondary};
    opacity: 0.7;
  }

  &:focus {
    outline: 1px solid ${props => props.theme.colors.accent};
    outline-offset: 2px;
    background: rgba(0, 0, 0, 0.9);
    box-shadow: 0 0 10px ${props => props.theme.colors.glow};
  }

  ${media.tablet} {
    padding: ${spacing.tablet.sm};
    margin-bottom: ${spacing.tablet.sm};
  }
`;

/**
 * Sort Controls
 */
const SortControls = styled.div`
  display: flex;
  gap: ${spacing.mobile.xs};
  flex-wrap: wrap;

  ${media.tablet} {
    gap: ${spacing.tablet.xs};
  }
`;

const SortButton = styled.button<{
  theme: ThemeConfig;
  $active: boolean;
}>`
  padding: ${spacing.mobile.xs} ${spacing.mobile.sm};
  background: ${props =>
    props.$active ? 'rgba(0, 0, 0, 0.8)' : 'transparent'};
  border: 1px solid
    ${props =>
      props.$active
        ? props.theme.colors.primary
        : props.theme.colors.secondary};
  color: ${props =>
    props.$active ? props.theme.colors.primary : props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props =>
    props.$active ? props.theme.effects.phosphorGlow : 'none'};
  cursor: pointer;
  transition: all 0.2s ease-in-out;
  min-height: 32px;

  &:hover {
    border-color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 8px ${props => props.theme.colors.glow};
  }

  &:active {
    transform: scale(0.98);
  }
`;

/**
 * Process Item
 */
const ProcessItem = styled.div<{
  theme: ThemeConfig;
  $status: string;
}>`
  padding: ${spacing.mobile.md};
  border-bottom: 1px solid ${props => props.theme.colors.secondary}40;
  background: rgba(0, 0, 0, 0.4);
  transition: all 0.2s ease-in-out;
  cursor: pointer;
  position: relative;
  z-index: 2;
  min-height: 80px;
  display: flex;
  flex-direction: column;
  gap: ${spacing.mobile.xs};

  ${media.tablet} {
    padding: ${spacing.tablet.md};
    gap: ${spacing.tablet.xs};
    min-height: 90px;
  }

  ${media.desktop} {
    padding: ${spacing.desktop.md};
    gap: ${spacing.desktop.sm};
    min-height: 100px;
  }

  /* Status indicator */
  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 4px;
    background: ${props => {
      switch (props.$status) {
        case 'Running':
          return '#44ff44';
        case 'Sleeping':
          return '#ffff44';
        case 'Stopped':
          return '#ff4444';
        case 'Zombie':
          return '#ff8844';
        default:
          return props.theme.colors.secondary;
      }
    }};
    box-shadow: 0 0 8px
      ${props => {
        switch (props.$status) {
          case 'Running':
            return '#44ff4480';
          case 'Sleeping':
            return '#ffff4480';
          case 'Stopped':
            return '#ff444480';
          case 'Zombie':
            return '#ff884480';
          default:
            return props.theme.colors.glow;
        }
      }};
  }

  &:hover {
    background: rgba(0, 0, 0, 0.6);
    border-color: ${props => props.theme.colors.primary};
    box-shadow: 0 0 8px ${props => props.theme.colors.glow};
  }

  &:active {
    background: rgba(0, 0, 0, 0.8);
    transform: scale(0.98);
  }
`;

/**
 * Process Header
 */
const ProcessHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: ${spacing.mobile.sm};
`;

/**
 * Process Name
 */
const ProcessName = styled.div<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: bold;
  flex: 1;
  word-break: break-word;
`;

/**
 * Process PID
 */
const ProcessPID = styled.div<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  flex-shrink: 0;
`;

/**
 * Process Stats
 */
const ProcessStats = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${spacing.mobile.sm};

  ${media.tablet} {
    grid-template-columns: 1fr 1fr 1fr;
    gap: ${spacing.tablet.sm};
  }

  ${media.desktop} {
    grid-template-columns: 1fr 1fr 1fr 1fr;
    gap: ${spacing.desktop.sm};
  }
`;

/**
 * Process Stat Item
 */
const ProcessStatItem = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

/**
 * Process Stat Label
 */
const ProcessStatLabel = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  opacity: 0.8;
`;

/**
 * Process Stat Value
 */
const ProcessStatValue = styled.span<{
  theme: ThemeConfig;
  $critical?: boolean;
}>`
  color: ${props => (props.$critical ? '#ff4444' : props.theme.colors.primary)};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props =>
    props.$critical ? '0 0 8px #ff4444' : props.theme.effects.phosphorGlow};
  font-weight: bold;
`;

/**
 * Mobile Process List Component
 */
export const MobileProcessList: React.FC<MobileProcessListProps> = ({
  processes = [],
  isLoading = false,
  className = '',
  onProcessSelect,
  enableVirtualScrolling = true,
  maxHeight = '500px',
  sortBy = 'cpu',
  sortOrder = 'desc',
  onSortChange,
  searchQuery = '',
  onSearchChange,
}) => {
  const { themeConfig } = useTheme();
  const [localSearchQuery, setLocalSearchQuery] = useState(searchQuery);
  const [localSortBy, setLocalSortBy] = useState(sortBy);
  const [localSortOrder, setLocalSortOrder] = useState(sortOrder);

  /**
   * Format bytes to human readable format
   */
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  /**
   * Format bytes per second
   */
  const formatBytesPerSec = (bytesPerSec: number): string => {
    return `${formatBytes(bytesPerSec)}/s`;
  };

  /**
   * Handle search input change
   */
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setLocalSearchQuery(query);
    if (onSearchChange) {
      onSearchChange(query);
    }
  };

  /**
   * Handle sort change
   */
  const handleSortChange = (newSortBy: string) => {
    const newSortOrder =
      newSortBy === localSortBy && localSortOrder === 'desc' ? 'asc' : 'desc';
    setLocalSortBy(newSortBy as 'cpu' | 'memory' | 'name' | 'pid');
    setLocalSortOrder(newSortOrder);

    if (onSortChange) {
      onSortChange(newSortBy, newSortOrder);
    }
  };

  /**
   * Filter and sort processes
   */
  const filteredAndSortedProcesses = useMemo(() => {
    let filtered = processes;

    // Filter by search query
    if (localSearchQuery) {
      const query = localSearchQuery.toLowerCase();
      filtered = processes.filter(
        process =>
          process.name.toLowerCase().includes(query) ||
          process.pid.toString().includes(query) ||
          (process.commandLine &&
            process.commandLine.toLowerCase().includes(query))
      );
    }

    // Sort processes
    filtered.sort((a, b) => {
      let aValue: number | string;
      let bValue: number | string;

      switch (localSortBy) {
        case 'cpu':
          aValue = a.cpuUsage;
          bValue = b.cpuUsage;
          break;
        case 'memory':
          aValue = a.memoryUsage;
          bValue = b.memoryUsage;
          break;
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'pid':
          aValue = a.pid;
          bValue = b.pid;
          break;
        default:
          aValue = a.cpuUsage;
          bValue = b.cpuUsage;
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return localSortOrder === 'asc'
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      } else {
        return localSortOrder === 'asc'
          ? (aValue as number) - (bValue as number)
          : (bValue as number) - (aValue as number);
      }
    });

    return filtered;
  }, [processes, localSearchQuery, localSortBy, localSortOrder]);

  /**
   * Handle process selection
   */
  const handleProcessSelect = (process: ProcessData) => {
    if (onProcessSelect) {
      onProcessSelect(process);
    }
  };

  /**
   * Render loading state
   */
  if (isLoading) {
    return (
      <ProcessListContainer theme={themeConfig} className={className}>
        <ProcessListHeader theme={themeConfig}>
          <div className="crt-text">Loading processes...</div>
        </ProcessListHeader>
      </ProcessListContainer>
    );
  }

  return (
    <ProcessListContainer theme={themeConfig} className={className}>
      <ProcessListHeader theme={themeConfig}>
        {/* Search Input */}
        <SearchInput
          theme={themeConfig}
          type="text"
          placeholder="Search processes..."
          value={localSearchQuery}
          onChange={handleSearchChange}
        />

        {/* Sort Controls */}
        <SortControls>
          <SortButton
            theme={themeConfig}
            $active={localSortBy === 'cpu'}
            onClick={() => handleSortChange('cpu')}
          >
            CPU{' '}
            {localSortBy === 'cpu' && (localSortOrder === 'desc' ? '↓' : '↑')}
          </SortButton>
          <SortButton
            theme={themeConfig}
            $active={localSortBy === 'memory'}
            onClick={() => handleSortChange('memory')}
          >
            MEM{' '}
            {localSortBy === 'memory' &&
              (localSortOrder === 'desc' ? '↓' : '↑')}
          </SortButton>
          <SortButton
            theme={themeConfig}
            $active={localSortBy === 'name'}
            onClick={() => handleSortChange('name')}
          >
            NAME{' '}
            {localSortBy === 'name' && (localSortOrder === 'desc' ? '↓' : '↑')}
          </SortButton>
          <SortButton
            theme={themeConfig}
            $active={localSortBy === 'pid'}
            onClick={() => handleSortChange('pid')}
          >
            PID{' '}
            {localSortBy === 'pid' && (localSortOrder === 'desc' ? '↓' : '↑')}
          </SortButton>
        </SortControls>
      </ProcessListHeader>

      {/* Process List */}
      <ScrollableContainer
        maxHeight={maxHeight}
        enableVirtualScrolling={enableVirtualScrolling}
        itemHeight={80}
        overscan={5}
      >
        <MobileList itemMinHeight="80px">
          {filteredAndSortedProcesses.map(process => (
            <ProcessItem
              key={process.pid}
              theme={themeConfig}
              $status={process.status}
              onClick={() => handleProcessSelect(process)}
            >
              <ProcessHeader>
                <ProcessName theme={themeConfig}>{process.name}</ProcessName>
                <ProcessPID theme={themeConfig}>PID: {process.pid}</ProcessPID>
              </ProcessHeader>

              <ProcessStats>
                <ProcessStatItem>
                  <ProcessStatLabel theme={themeConfig}>CPU</ProcessStatLabel>
                  <ProcessStatValue
                    theme={themeConfig}
                    $critical={process.cpuUsage >= 80}
                  >
                    {process.cpuUsage.toFixed(1)}%
                  </ProcessStatValue>
                </ProcessStatItem>

                <ProcessStatItem>
                  <ProcessStatLabel theme={themeConfig}>
                    MEMORY
                  </ProcessStatLabel>
                  <ProcessStatValue
                    theme={themeConfig}
                    $critical={process.memoryPercentage >= 80}
                  >
                    {formatBytes(process.memoryUsage)}
                  </ProcessStatValue>
                </ProcessStatItem>

                <ProcessStatItem>
                  <ProcessStatLabel theme={themeConfig}>
                    STATUS
                  </ProcessStatLabel>
                  <ProcessStatValue theme={themeConfig}>
                    {process.status}
                  </ProcessStatValue>
                </ProcessStatItem>

                {process.threadCount && (
                  <ProcessStatItem>
                    <ProcessStatLabel theme={themeConfig}>
                      THREADS
                    </ProcessStatLabel>
                    <ProcessStatValue theme={themeConfig}>
                      {process.threadCount}
                    </ProcessStatValue>
                  </ProcessStatItem>
                )}
              </ProcessStats>

              {/* Disk I/O Stats */}
              {(process.diskUsage.readBytesPerSec > 0 ||
                process.diskUsage.writeBytesPerSec > 0) && (
                <ProcessStats style={{ marginTop: spacing.mobile.xs }}>
                  <ProcessStatItem>
                    <ProcessStatLabel theme={themeConfig}>
                      READ
                    </ProcessStatLabel>
                    <ProcessStatValue theme={themeConfig}>
                      {formatBytesPerSec(process.diskUsage.readBytesPerSec)}
                    </ProcessStatValue>
                  </ProcessStatItem>
                  <ProcessStatItem>
                    <ProcessStatLabel theme={themeConfig}>
                      WRITE
                    </ProcessStatLabel>
                    <ProcessStatValue theme={themeConfig}>
                      {formatBytesPerSec(process.diskUsage.writeBytesPerSec)}
                    </ProcessStatValue>
                  </ProcessStatItem>
                </ProcessStats>
              )}
            </ProcessItem>
          ))}
        </MobileList>
      </ScrollableContainer>

      {filteredAndSortedProcesses.length === 0 && (
        <div
          style={{
            padding: spacing.mobile.xl,
            textAlign: 'center',
            position: 'relative',
            zIndex: 2,
          }}
        >
          <div className="crt-text">
            {localSearchQuery
              ? 'No processes match your search'
              : 'No processes available'}
          </div>
        </div>
      )}
    </ProcessListContainer>
  );
};

//! Screen Buffer Management System
//!
//! Provides efficient content management and diffing algorithms for optimized display updates.
//! The screen buffer tracks content changes and provides line-by-line update mechanisms
//! to minimize terminal I/O operations.

use super::error::{DisplayError, DisplayResult};
use super::traits::ScreenBufferManager;
use std::collections::HashMap;

/// Screen buffer for managing display content and tracking changes
#[derive(Debug, Clone)]
pub struct ScreenBuffer {
    /// Current buffer content (line number -> content)
    lines: HashMap<usize, String>,
    /// Previous buffer content for diffing
    previous_lines: HashMap<usize, String>,
    /// Buffer dimensions
    width: u16,
    height: u16,
    /// Lines that have changed since last update
    changed_lines: Vec<usize>,
    /// Whether the buffer has been modified
    is_dirty: bool,
    /// Maximum line length to prevent overflow
    max_line_length: usize,
}

impl ScreenBuffer {
    /// Create a new screen buffer with specified dimensions
    pub fn new(width: u16, height: u16) -> Self {
        Self {
            lines: HashMap::new(),
            previous_lines: HashMap::new(),
            width,
            height,
            changed_lines: Vec::new(),
            is_dirty: false,
            max_line_length: width as usize,
        }
    }

    /// Create a screen buffer with automatic terminal size detection
    pub fn with_terminal_size() -> DisplayResult<Self> {
        let (width, height) = terminal_size::terminal_size()
            .map(|(w, h)| (w.0, h.0))
            .unwrap_or((80, 24));

        Ok(Self::new(width, height))
    }

    /// Update a specific line in the buffer
    pub fn update_line(&mut self, line_num: usize, content: &str) -> DisplayResult<()> {
        if line_num >= self.height as usize {
            return Err(DisplayError::BufferOverflow);
        }

        // Truncate content if it exceeds maximum line length
        let truncated_content = if content.len() > self.max_line_length {
            if self.max_line_length <= 3 {
                // For very small buffers, just take the first characters without ellipsis
                content
                    .chars()
                    .take(self.max_line_length)
                    .collect::<String>()
            } else {
                let mut truncated = content
                    .chars()
                    .take(self.max_line_length - 3)
                    .collect::<String>();
                truncated.push_str("...");
                truncated
            }
        } else {
            content.to_string()
        };

        // Check if the line has actually changed
        let has_changed = match self.lines.get(&line_num) {
            Some(existing_content) => existing_content != &truncated_content,
            None => !truncated_content.is_empty(),
        };

        if has_changed {
            self.lines.insert(line_num, truncated_content);
            if !self.changed_lines.contains(&line_num) {
                self.changed_lines.push(line_num);
            }
            self.is_dirty = true;
        }

        Ok(())
    }

    /// Update multiple lines at once
    pub fn update_lines(&mut self, lines: &[(usize, String)]) -> DisplayResult<()> {
        for (line_num, content) in lines {
            self.update_line(*line_num, content)?;
        }
        Ok(())
    }

    /// Get the content of a specific line
    pub fn get_line(&self, line_num: usize) -> Option<&String> {
        self.lines.get(&line_num)
    }

    /// Get all lines as a vector (with empty strings for missing lines)
    pub fn get_all_lines(&self) -> Vec<String> {
        let mut result = Vec::with_capacity(self.height as usize);
        for i in 0..self.height as usize {
            result.push(self.lines.get(&i).cloned().unwrap_or_else(String::new));
        }
        result
    }

    /// Get lines that have changed since the last commit
    pub fn get_changed_lines_with_content(&self) -> Vec<(usize, String)> {
        self.changed_lines
            .iter()
            .filter_map(|&line_num| {
                self.lines
                    .get(&line_num)
                    .map(|content| (line_num, content.clone()))
            })
            .collect()
    }

    /// Commit changes and update the previous state
    pub fn commit_changes(&mut self) {
        self.previous_lines = self.lines.clone();
        self.changed_lines.clear();
        self.is_dirty = false;
    }

    /// Check if the buffer has uncommitted changes
    pub fn is_dirty(&self) -> bool {
        self.is_dirty
    }

    /// Get the number of changed lines
    pub fn changed_line_count(&self) -> usize {
        self.changed_lines.len()
    }

    /// Calculate diff between current and previous state
    pub fn calculate_diff(&self) -> Vec<BufferDiff> {
        let mut diffs = Vec::new();

        // Find all line numbers that exist in either current or previous state
        let mut all_line_nums: Vec<usize> = self
            .lines
            .keys()
            .chain(self.previous_lines.keys())
            .copied()
            .collect();
        all_line_nums.sort_unstable();
        all_line_nums.dedup();

        for line_num in all_line_nums {
            let current = self.lines.get(&line_num);
            let previous = self.previous_lines.get(&line_num);

            match (current, previous) {
                (Some(current_content), Some(previous_content)) => {
                    if current_content != previous_content {
                        diffs.push(BufferDiff::Modified {
                            line_num,
                            old_content: previous_content.clone(),
                            new_content: current_content.clone(),
                        });
                    }
                }
                (Some(current_content), None) => {
                    diffs.push(BufferDiff::Added {
                        line_num,
                        content: current_content.clone(),
                    });
                }
                (None, Some(previous_content)) => {
                    diffs.push(BufferDiff::Removed {
                        line_num,
                        content: previous_content.clone(),
                    });
                }
                (None, None) => {
                    // This shouldn't happen given our logic above
                }
            }
        }

        diffs
    }

    /// Apply a diff to the buffer
    pub fn apply_diff(&mut self, diff: &BufferDiff) -> DisplayResult<()> {
        match diff {
            BufferDiff::Added { line_num, content }
            | BufferDiff::Modified {
                line_num,
                new_content: content,
                ..
            } => {
                self.update_line(*line_num, content)?;
            }
            BufferDiff::Removed { line_num, .. } => {
                self.lines.remove(line_num);
                if !self.changed_lines.contains(line_num) {
                    self.changed_lines.push(*line_num);
                }
                self.is_dirty = true;
            }
        }
        Ok(())
    }

    /// Optimize buffer by removing empty lines at the end
    pub fn optimize(&mut self) {
        let max_line_with_content = self
            .lines
            .keys()
            .filter(|&&line_num| {
                self.lines
                    .get(&line_num)
                    .map(|content| !content.is_empty())
                    .unwrap_or(false)
            })
            .max()
            .copied();

        if let Some(max_line) = max_line_with_content {
            // Remove empty lines beyond the last line with content
            let lines_to_remove: Vec<usize> = self
                .lines
                .keys()
                .filter(|&&line_num| line_num > max_line)
                .filter(|&&line_num| {
                    self.lines
                        .get(&line_num)
                        .map(|content| content.is_empty())
                        .unwrap_or(true)
                })
                .copied()
                .collect();

            for line_num in lines_to_remove {
                self.lines.remove(&line_num);
            }
        }
    }

    /// Get buffer statistics
    pub fn stats(&self) -> BufferStats {
        let total_lines = self.lines.len();
        let non_empty_lines = self
            .lines
            .values()
            .filter(|content| !content.is_empty())
            .count();
        let total_characters = self.lines.values().map(|content| content.len()).sum();

        BufferStats {
            total_lines,
            non_empty_lines,
            total_characters,
            changed_lines: self.changed_lines.len(),
            is_dirty: self.is_dirty,
            width: self.width,
            height: self.height,
        }
    }
}

impl ScreenBufferManager for ScreenBuffer {
    /// Update buffer content from a multi-line string
    fn update_content(&mut self, content: &str) -> DisplayResult<()> {
        // Split content into lines and update each one
        for (line_num, line) in content.lines().enumerate() {
            if line_num >= self.height as usize {
                break; // Don't exceed buffer height
            }
            self.update_line(line_num, line)?;
        }

        // Clear any remaining lines that weren't updated
        let content_line_count = content.lines().count();
        for line_num in content_line_count..self.height as usize {
            if self.lines.contains_key(&line_num) {
                self.update_line(line_num, "")?;
            }
        }

        Ok(())
    }

    /// Get changed lines since last commit
    fn get_changed_lines(&self) -> Vec<(usize, String)> {
        self.get_changed_lines_with_content()
    }

    /// Clear the entire buffer
    fn clear(&mut self) {
        self.lines.clear();
        self.changed_lines = (0..self.height as usize).collect();
        self.is_dirty = true;
    }

    /// Resize the buffer
    fn resize(&mut self, width: u16, height: u16) {
        let old_height = self.height;
        self.width = width;
        self.height = height;
        self.max_line_length = width as usize;

        // If height decreased, remove lines beyond new height
        if height < old_height {
            let lines_to_remove: Vec<usize> = self
                .lines
                .keys()
                .filter(|&&line_num| line_num >= height as usize)
                .copied()
                .collect();

            for line_num in lines_to_remove {
                self.lines.remove(&line_num);
            }
        }

        // Truncate existing lines if width decreased
        let new_max_length = width as usize;
        for (line_num, content) in self.lines.iter_mut() {
            if content.len() > new_max_length {
                let truncated = if new_max_length > 3 {
                    let mut truncated =
                        content.chars().take(new_max_length - 3).collect::<String>();
                    truncated.push_str("...");
                    truncated
                } else {
                    content.chars().take(new_max_length).collect::<String>()
                };

                *content = truncated;
                if !self.changed_lines.contains(line_num) {
                    self.changed_lines.push(*line_num);
                }
                self.is_dirty = true;
            }
        }
    }

    /// Get buffer dimensions
    fn dimensions(&self) -> (u16, u16) {
        (self.width, self.height)
    }
}

/// Represents a difference between two buffer states
#[derive(Debug, Clone, PartialEq)]
pub enum BufferDiff {
    /// A line was added
    Added { line_num: usize, content: String },
    /// A line was modified
    Modified {
        line_num: usize,
        old_content: String,
        new_content: String,
    },
    /// A line was removed
    Removed { line_num: usize, content: String },
}

/// Buffer statistics
#[derive(Debug, Clone)]
pub struct BufferStats {
    pub total_lines: usize,
    pub non_empty_lines: usize,
    pub total_characters: usize,
    pub changed_lines: usize,
    pub is_dirty: bool,
    pub width: u16,
    pub height: u16,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_screen_buffer_creation() {
        let buffer = ScreenBuffer::new(80, 24);
        assert_eq!(buffer.dimensions(), (80, 24));
        assert!(!buffer.is_dirty());
        assert_eq!(buffer.changed_line_count(), 0);
    }

    #[test]
    fn test_line_updates() {
        let mut buffer = ScreenBuffer::new(80, 24);

        // Update a line
        buffer.update_line(0, "Hello, World!").unwrap();
        assert!(buffer.is_dirty());
        assert_eq!(buffer.changed_line_count(), 1);
        assert_eq!(buffer.get_line(0), Some(&"Hello, World!".to_string()));

        // Update the same line with same content (should not mark as changed again)
        let initial_changed_count = buffer.changed_line_count();
        buffer.update_line(0, "Hello, World!").unwrap();
        assert_eq!(buffer.changed_line_count(), initial_changed_count);

        // Update with different content
        buffer.update_line(0, "Hello, Rust!").unwrap();
        assert_eq!(buffer.get_line(0), Some(&"Hello, Rust!".to_string()));
    }

    #[test]
    fn test_line_truncation() {
        let mut buffer = ScreenBuffer::new(10, 24);

        // Update with content longer than max line length
        buffer
            .update_line(0, "This is a very long line that should be truncated")
            .unwrap();
        let line = buffer.get_line(0).unwrap();
        assert!(line.len() <= 10);
        assert!(line.ends_with("..."));
    }

    #[test]
    fn test_buffer_overflow() {
        let mut buffer = ScreenBuffer::new(80, 5);

        // Try to update a line beyond buffer height
        let result = buffer.update_line(10, "This should fail");
        assert!(matches!(result, Err(DisplayError::BufferOverflow)));
    }

    #[test]
    fn test_content_update() {
        let mut buffer = ScreenBuffer::new(80, 24);

        let content = "Line 1\nLine 2\nLine 3";
        buffer.update_content(content).unwrap();

        assert_eq!(buffer.get_line(0), Some(&"Line 1".to_string()));
        assert_eq!(buffer.get_line(1), Some(&"Line 2".to_string()));
        assert_eq!(buffer.get_line(2), Some(&"Line 3".to_string()));
        assert_eq!(buffer.changed_line_count(), 3);
    }

    #[test]
    fn test_diff_calculation() {
        let mut buffer = ScreenBuffer::new(80, 24);

        // Initial state
        buffer.update_line(0, "Original line").unwrap();
        buffer.update_line(1, "Another line").unwrap();
        buffer.commit_changes();

        // Modify state
        buffer.update_line(0, "Modified line").unwrap(); // Modified
        buffer.update_line(2, "New line").unwrap(); // Added
        buffer.lines.remove(&1); // Simulate removal
        buffer.changed_lines.push(1);
        buffer.is_dirty = true;

        let diffs = buffer.calculate_diff();
        assert_eq!(diffs.len(), 3);

        // Check that we have the expected diff types
        let has_modified = diffs
            .iter()
            .any(|d| matches!(d, BufferDiff::Modified { .. }));
        let has_added = diffs.iter().any(|d| matches!(d, BufferDiff::Added { .. }));
        let has_removed = diffs
            .iter()
            .any(|d| matches!(d, BufferDiff::Removed { .. }));

        assert!(has_modified);
        assert!(has_added);
        assert!(has_removed);
    }

    #[test]
    fn test_buffer_resize() {
        let mut buffer = ScreenBuffer::new(80, 24);

        // Add some content
        buffer.update_line(0, "Short line").unwrap();
        buffer
            .update_line(
                1,
                "This is a very long line that will be truncated when we resize",
            )
            .unwrap();
        buffer.update_line(20, "Line near end").unwrap();

        // Resize to smaller dimensions
        buffer.resize(20, 10);
        assert_eq!(buffer.dimensions(), (20, 10));

        // Check that line beyond new height was removed
        assert!(buffer.get_line(20).is_none());

        // Check that long line was truncated
        let line1 = buffer.get_line(1).unwrap();
        assert!(line1.len() <= 20);
        assert!(line1.ends_with("..."));
    }

    #[test]
    fn test_buffer_clear() {
        let mut buffer = ScreenBuffer::new(80, 24);

        // Add some content
        buffer.update_line(0, "Line 1").unwrap();
        buffer.update_line(1, "Line 2").unwrap();
        buffer.commit_changes();

        // Clear buffer
        buffer.clear();
        assert!(buffer.is_dirty());
        assert_eq!(buffer.changed_line_count(), 24); // All lines marked as changed
        assert!(buffer.get_line(0).is_none());
        assert!(buffer.get_line(1).is_none());
    }

    #[test]
    fn test_buffer_stats() {
        let mut buffer = ScreenBuffer::new(80, 24);

        buffer.update_line(0, "Hello").unwrap();
        buffer.update_line(1, "World").unwrap();
        buffer.update_line(2, "Test").unwrap(); // Non-empty line

        let stats = buffer.stats();
        assert_eq!(stats.total_lines, 3);
        assert_eq!(stats.non_empty_lines, 3);
        assert_eq!(stats.total_characters, 14); // "Hello" + "World" + "Test"
        assert_eq!(stats.changed_lines, 3); // All lines are changed
        assert!(stats.is_dirty);
        assert_eq!(stats.width, 80);
        assert_eq!(stats.height, 24);
    }

    #[test]
    fn test_buffer_optimization() {
        let mut buffer = ScreenBuffer::new(80, 24);

        // Add content with empty lines at the end
        buffer.update_line(0, "Content").unwrap();
        buffer.update_line(1, "More content").unwrap();
        buffer.update_line(10, "").unwrap(); // Empty line beyond content
        buffer.update_line(15, "").unwrap(); // Another empty line

        buffer.optimize();

        // Empty lines beyond content should be removed
        assert!(buffer.get_line(10).is_none());
        assert!(buffer.get_line(15).is_none());

        // Content lines should remain
        assert_eq!(buffer.get_line(0), Some(&"Content".to_string()));
        assert_eq!(buffer.get_line(1), Some(&"More content".to_string()));
    }

    #[test]
    fn test_advanced_diffing_algorithms() {
        let mut buffer = ScreenBuffer::new(80, 24);

        // Set up initial state with multiple lines
        buffer.update_line(0, "Line 0: Original").unwrap();
        buffer.update_line(1, "Line 1: Original").unwrap();
        buffer.update_line(2, "Line 2: Original").unwrap();
        buffer.update_line(3, "Line 3: Original").unwrap();
        buffer.update_line(4, "Line 4: Original").unwrap();
        buffer.commit_changes();

        // Make various types of changes
        buffer.update_line(0, "Line 0: Modified").unwrap(); // Modified
        buffer.update_line(1, "Line 1: Original").unwrap(); // Unchanged
        buffer.update_line(2, "Line 2: Changed").unwrap(); // Modified
                                                           // Line 3 removed (simulate by not updating)
        buffer.lines.remove(&3);
        buffer.changed_lines.push(3);
        buffer.update_line(5, "Line 5: New").unwrap(); // Added
        buffer.update_line(6, "Line 6: Another New").unwrap(); // Added
        buffer.is_dirty = true;

        let diffs = buffer.calculate_diff();

        // Verify we have the expected number of changes
        assert!(diffs.len() >= 4); // At least 2 modified, 1 removed, 2 added

        // Check specific diff types
        let modified_count = diffs
            .iter()
            .filter(|d| matches!(d, BufferDiff::Modified { .. }))
            .count();
        let added_count = diffs
            .iter()
            .filter(|d| matches!(d, BufferDiff::Added { .. }))
            .count();
        let removed_count = diffs
            .iter()
            .filter(|d| matches!(d, BufferDiff::Removed { .. }))
            .count();

        assert_eq!(modified_count, 2); // Lines 0 and 2
        assert_eq!(added_count, 2); // Lines 5 and 6
        assert_eq!(removed_count, 1); // Line 3
    }

    #[test]
    fn test_efficient_line_comparison() {
        let mut buffer = ScreenBuffer::new(80, 24);

        // Test identical content detection
        buffer.update_line(0, "Identical content").unwrap();
        let initial_changed_count = buffer.changed_line_count();

        // Update with same content - should not mark as changed
        buffer.update_line(0, "Identical content").unwrap();
        assert_eq!(buffer.changed_line_count(), initial_changed_count);

        // Test whitespace sensitivity
        buffer.update_line(1, "Content with spaces").unwrap();
        buffer.commit_changes();
        buffer.update_line(1, "Content with  spaces").unwrap(); // Extra space
        assert!(buffer.is_dirty());

        // Test case sensitivity
        buffer.update_line(2, "Case Sensitive").unwrap();
        buffer.commit_changes();
        buffer.update_line(2, "case sensitive").unwrap(); // Different case
        assert!(buffer.is_dirty());
    }

    #[test]
    fn test_buffer_memory_management() {
        let mut buffer = ScreenBuffer::new(80, 24);

        // Fill buffer with content
        for i in 0..24 {
            buffer
                .update_line(i, &format!("Line {}: Content", i))
                .unwrap();
        }

        let initial_stats = buffer.stats();
        assert_eq!(initial_stats.total_lines, 24);
        assert_eq!(initial_stats.non_empty_lines, 24);

        // Clear half the buffer
        for i in 12..24 {
            buffer.update_line(i, "").unwrap();
        }

        buffer.optimize();
        let optimized_stats = buffer.stats();

        // Should have fewer non-empty lines after optimization
        assert!(optimized_stats.non_empty_lines < initial_stats.non_empty_lines);
        assert_eq!(optimized_stats.non_empty_lines, 12);
    }

    #[test]
    fn test_buffer_edge_cases() {
        let mut buffer = ScreenBuffer::new(1, 1); // Minimal buffer

        // Test single character buffer
        buffer.update_line(0, "A").unwrap();
        assert_eq!(buffer.get_line(0), Some(&"A".to_string()));

        // Test overflow in minimal buffer
        buffer.update_line(0, "Too long").unwrap();
        let line = buffer.get_line(0).unwrap();
        assert_eq!(line.len(), 1); // Should be truncated to "T"
        assert_eq!(line, "T"); // Should be just the first character

        // Test out of bounds access
        assert!(buffer.update_line(1, "Out of bounds").is_err());
        assert!(buffer.get_line(1).is_none());
    }

    #[test]
    fn test_buffer_performance_characteristics() {
        let mut buffer = ScreenBuffer::new(200, 100); // Large buffer

        let start_time = std::time::Instant::now();

        // Perform many updates
        for i in 0..100 {
            for j in 0..10 {
                let content = format!("Line {}-{}: Performance test content", i, j);
                buffer.update_line(i, &content).unwrap();
            }
        }

        let update_time = start_time.elapsed();

        // Calculate diff performance
        let diff_start = std::time::Instant::now();
        let _diffs = buffer.calculate_diff();
        let diff_time = diff_start.elapsed();

        // Performance should be reasonable (these are loose bounds for CI)
        assert!(
            update_time.as_millis() < 1000,
            "Updates took too long: {:?}",
            update_time
        );
        assert!(
            diff_time.as_millis() < 100,
            "Diff calculation took too long: {:?}",
            diff_time
        );

        // Verify correctness wasn't sacrificed for performance
        assert_eq!(buffer.stats().total_lines, 100);
        assert!(buffer.is_dirty());
    }

    #[test]
    fn test_buffer_content_integrity() {
        let mut buffer = ScreenBuffer::new(80, 24);

        // Test Unicode content handling
        buffer
            .update_line(0, "Unicode: 🦀 Rust 中文 العربية")
            .unwrap();
        let line = buffer.get_line(0).unwrap();
        assert!(line.contains("🦀"));
        assert!(line.contains("Rust"));
        assert!(line.contains("中文"));

        // Test special characters
        buffer.update_line(1, "Special: \t\n\r\\\"'").unwrap();
        let line = buffer.get_line(1).unwrap();
        assert!(!line.is_empty()); // Should handle special chars without crashing

        // Test very long content truncation
        let long_content = "A".repeat(1000);
        buffer.update_line(2, &long_content).unwrap();
        let line = buffer.get_line(2).unwrap();
        assert!(line.len() <= 80); // Should be truncated to buffer width
        assert!(line.ends_with("...")); // Should have truncation indicator
    }
}

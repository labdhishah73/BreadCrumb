"""
Curated DSA sheet index (metadata + source links only for external platforms)
plus original concise summaries and Python-verified test suites for core problems.
"""

from typing import Any

# Full verified problems: original descriptions, exact solve(...) signature,
# edge-case test suites, and hidden reference solutions verified at test time.
VERIFIED_PROBLEMS: dict[str, dict[str, Any]] = {
    "two-sum": {
        "description": (
            "Given a list of integers `nums` and a target integer `target`, return the "
            "two distinct indices whose values add up to `target`.\n\n"
            "Example: `nums = [2, 7, 11, 15], target = 9` -> `[0, 1]`"
        ),
        "starter_code": "def solve(nums, target):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[2, 7, 11, 15], 9], "expected": [0, 1]},
            {"args": [[3, 2, 4], 6], "expected": [1, 2]},
            {"args": [[3, 3], 6], "expected": [0, 1]},
            {"args": [[-1, -2, -3, -4, -5], -8], "expected": [2, 4]},
        ],
        "reference_solution": (
            "def solve(nums, target):\n"
            "    seen = {}\n"
            "    for i, num in enumerate(nums):\n"
            "        need = target - num\n"
            "        if need in seen:\n"
            "            return [seen[need], i]\n"
            "        seen[num] = i\n"
        ),
    },
    "contains-duplicate": {
        "description": (
            "Return `True` if any integer appears at least twice in `nums`, "
            "otherwise return `False`.\n\n"
            "Example: `nums = [1, 2, 3, 1]` -> `True`"
        ),
        "starter_code": "def solve(nums):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[1, 2, 3, 1]], "expected": True},
            {"args": [[1, 2, 3, 4]], "expected": False},
            {"args": [[]], "expected": False},
            {"args": [[0, 0]], "expected": True},
        ],
        "reference_solution": "def solve(nums):\n    return len(set(nums)) != len(nums)\n",
    },
    "valid-anagram": {
        "description": (
            "Given two strings `s` and `t`, return `True` if `t` is a rearrangement "
            "of the exact same characters in `s`, else `False`.\n\n"
            "Example: `s = 'anagram', t = 'nagaram'` -> `True`"
        ),
        "starter_code": "def solve(s, t):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": ["anagram", "nagaram"], "expected": True},
            {"args": ["rat", "car"], "expected": False},
            {"args": ["", ""], "expected": True},
            {"args": ["aacc", "ccac"], "expected": False},
        ],
        "reference_solution": (
            "def solve(s, t):\n"
            "    if len(s) != len(t):\n"
            "        return False\n"
            "    counts = {}\n"
            "    for ch in s:\n"
            "        counts[ch] = counts.get(ch, 0) + 1\n"
            "    for ch in t:\n"
            "        if counts.get(ch, 0) == 0:\n"
            "            return False\n"
            "        counts[ch] -= 1\n"
            "    return True\n"
        ),
    },
    "valid-palindrome": {
        "description": (
            "Ignoring case and non-alphanumeric characters, return `True` if string `s` "
            "reads the same forwards and backwards.\n\n"
            "Example: `s = 'A man, a plan, a canal: Panama'` -> `True`"
        ),
        "starter_code": "def solve(s):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": ["A man, a plan, a canal: Panama"], "expected": True},
            {"args": ["race a car"], "expected": False},
            {"args": [" "], "expected": True},
            {"args": ["0P"], "expected": False},
        ],
        "reference_solution": (
            "def solve(s):\n"
            "    filtered = [ch.lower() for ch in s if ch.isalnum()]\n"
            "    return filtered == filtered[::-1]\n"
        ),
    },
    "valid-parentheses": {
        "description": (
            "Check whether a string of brackets `'()'`, `'[]'`, `'{}'` is properly balanced "
            "and closed in the right order.\n\n"
            "Example: `s = '()[]{}'` -> `True`"
        ),
        "starter_code": "def solve(s):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": ["()"], "expected": True},
            {"args": ["()[]{}"], "expected": True},
            {"args": ["(]"], "expected": False},
            {"args": ["([)]"], "expected": False},
            {"args": [""], "expected": True},
            {"args": ["((("], "expected": False},
        ],
        "reference_solution": (
            "def solve(s):\n"
            "    pairs = {')': '(', ']': '[', '}': '{'}\n"
            "    stack = []\n"
            "    for ch in s:\n"
            "        if ch in pairs:\n"
            "            if not stack or stack.pop() != pairs[ch]:\n"
            "                return False\n"
            "        else:\n"
            "            stack.append(ch)\n"
            "    return len(stack) == 0\n"
        ),
    },
    "best-time-to-buy-and-sell-stock": {
        "description": (
            "Given daily stock prices in `prices`, return the maximum profit from one "
            "buy followed by one later sell. Return `0` if no profit is possible.\n\n"
            "Example: `prices = [7, 1, 5, 3, 6, 4]` -> `5`"
        ),
        "starter_code": "def solve(prices):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[7, 1, 5, 3, 6, 4]], "expected": 5},
            {"args": [[7, 6, 4, 3, 1]], "expected": 0},
            {"args": [[]], "expected": 0},
            {"args": [[2, 4, 1]], "expected": 2},
        ],
        "reference_solution": (
            "def solve(prices):\n"
            "    min_price = float('inf')\n"
            "    best = 0\n"
            "    for p in prices:\n"
            "        if p < min_price:\n"
            "            min_price = p\n"
            "        elif p - min_price > best:\n"
            "            best = p - min_price\n"
            "    return best\n"
        ),
    },
    "product-of-array-except-self": {
        "description": (
            "Return a list `res` where `res[i]` is the product of all elements in `nums` "
            "except `nums[i]`, without using division.\n\n"
            "Example: `nums = [1, 2, 3, 4]` -> `[24, 12, 8, 6]`"
        ),
        "starter_code": "def solve(nums):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[1, 2, 3, 4]], "expected": [24, 12, 8, 6]},
            {"args": [[-1, 1, 0, -3, 3]], "expected": [0, 0, 9, 0, 0]},
            {"args": [[2, 5]], "expected": [5, 2]},
        ],
        "reference_solution": (
            "def solve(nums):\n"
            "    n = len(nums)\n"
            "    res = [1] * n\n"
            "    prefix = 1\n"
            "    for i in range(n):\n"
            "        res[i] = prefix\n"
            "        prefix *= nums[i]\n"
            "    suffix = 1\n"
            "    for i in range(n - 1, -1, -1):\n"
            "        res[i] *= suffix\n"
            "        suffix *= nums[i]\n"
            "    return res\n"
        ),
    },
    "maximum-subarray": {
        "description": (
            "Return the largest possible sum of any non-empty contiguous subarray of `nums`.\n\n"
            "Example: `nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]` -> `6`"
        ),
        "starter_code": "def solve(nums):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], "expected": 6},
            {"args": [[1]], "expected": 1},
            {"args": [[-5, -2, -9]], "expected": -2},
            {"args": [[5, 4, -1, 7, 8]], "expected": 23},
        ],
        "reference_solution": (
            "def solve(nums):\n"
            "    curr = best = nums[0]\n"
            "    for x in nums[1:]:\n"
            "        curr = max(x, curr + x)\n"
            "        best = max(best, curr)\n"
            "    return best\n"
        ),
    },
    "maximum-product-subarray": {
        "description": (
            "Return the largest product from any non-empty contiguous subarray of `nums`.\n\n"
            "Example: `nums = [2, 3, -2, 4]` -> `6`"
        ),
        "starter_code": "def solve(nums):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[2, 3, -2, 4]], "expected": 6},
            {"args": [[-2, 0, -1]], "expected": 0},
            {"args": [[-2, 3, -4]], "expected": 24},
            {"args": [[-3]], "expected": -3},
        ],
        "reference_solution": (
            "def solve(nums):\n"
            "    best = curr_max = curr_min = nums[0]\n"
            "    for x in nums[1:]:\n"
            "        if x < 0:\n"
            "            curr_max, curr_min = curr_min, curr_max\n"
            "        curr_max = max(x, curr_max * x)\n"
            "        curr_min = min(x, curr_min * x)\n"
            "        best = max(best, curr_max)\n"
            "    return best\n"
        ),
    },
    "find-minimum-in-rotated-sorted-array": {
        "description": (
            "Given a sorted array of unique integers that has been rotated, return its minimum element "
            "in O(log n) time.\n\n"
            "Example: `nums = [3, 4, 5, 1, 2]` -> `1`"
        ),
        "starter_code": "def solve(nums):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[3, 4, 5, 1, 2]], "expected": 1},
            {"args": [[4, 5, 6, 7, 0, 1, 2]], "expected": 0},
            {"args": [[11, 13, 15, 17]], "expected": 11},
            {"args": [[2]], "expected": 2},
        ],
        "reference_solution": (
            "def solve(nums):\n"
            "    lo, hi = 0, len(nums) - 1\n"
            "    while lo < hi:\n"
            "        mid = (lo + hi) // 2\n"
            "        if nums[mid] > nums[hi]:\n"
            "            lo = mid + 1\n"
            "        else:\n"
            "            hi = mid\n"
            "    return nums[lo]\n"
        ),
    },
    "search-in-rotated-sorted-array": {
        "description": (
            "Given a rotated sorted array of distinct integers `nums` and a `target`, "
            "return the index of `target`, or `-1` if not present.\n\n"
            "Example: `nums = [4, 5, 6, 7, 0, 1, 2], target = 0` -> `4`"
        ),
        "starter_code": "def solve(nums, target):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[4, 5, 6, 7, 0, 1, 2], 0], "expected": 4},
            {"args": [[4, 5, 6, 7, 0, 1, 2], 3], "expected": -1},
            {"args": [[1], 0], "expected": -1},
            {"args": [[1], 1], "expected": 0},
        ],
        "reference_solution": (
            "def solve(nums, target):\n"
            "    lo, hi = 0, len(nums) - 1\n"
            "    while lo <= hi:\n"
            "        mid = (lo + hi) // 2\n"
            "        if nums[mid] == target:\n"
            "            return mid\n"
            "        if nums[lo] <= nums[mid]:\n"
            "            if nums[lo] <= target < nums[mid]:\n"
            "                hi = mid - 1\n"
            "            else:\n"
            "                lo = mid + 1\n"
            "        else:\n"
            "            if nums[mid] < target <= nums[hi]:\n"
            "                lo = mid + 1\n"
            "            else:\n"
            "                hi = mid - 1\n"
            "    return -1\n"
        ),
    },
    "binary-search": {
        "description": (
            "Given a sorted list `nums` and `target`, return the index of `target` "
            "or `-1` if it is missing.\n\n"
            "Example: `nums = [-1, 0, 3, 5, 9, 12], target = 9` -> `4`"
        ),
        "starter_code": "def solve(nums, target):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[-1, 0, 3, 5, 9, 12], 9], "expected": 4},
            {"args": [[-1, 0, 3, 5, 9, 12], 2], "expected": -1},
            {"args": [[], 5], "expected": -1},
            {"args": [[7], 7], "expected": 0},
        ],
        "reference_solution": (
            "def solve(nums, target):\n"
            "    lo, hi = 0, len(nums) - 1\n"
            "    while lo <= hi:\n"
            "        mid = (lo + hi) // 2\n"
            "        if nums[mid] == target:\n"
            "            return mid\n"
            "        if nums[mid] < target:\n"
            "            lo = mid + 1\n"
            "        else:\n"
            "            hi = mid - 1\n"
            "    return -1\n"
        ),
    },
    "container-with-most-water": {
        "description": (
            "Given non-negative bar heights in `height`, pick two indices that form the "
            "container holding the maximum water area.\n\n"
            "Example: `height = [1, 8, 6, 2, 5, 4, 8, 3, 7]` -> `49`"
        ),
        "starter_code": "def solve(height):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[1, 8, 6, 2, 5, 4, 8, 3, 7]], "expected": 49},
            {"args": [[1, 1]], "expected": 1},
            {"args": [[4, 3, 2, 1, 4]], "expected": 16},
        ],
        "reference_solution": (
            "def solve(height):\n"
            "    l, r = 0, len(height) - 1\n"
            "    best = 0\n"
            "    while l < r:\n"
            "        best = max(best, (r - l) * min(height[l], height[r]))\n"
            "        if height[l] < height[r]:\n"
            "            l += 1\n"
            "        else:\n"
            "            r -= 1\n"
            "    return best\n"
        ),
    },
    "climbing-stairs": {
        "description": (
            "You can climb `1` or `2` steps at a time. Return how many distinct ways "
            "there are to reach step `n`.\n\n"
            "Example: `n = 3` -> `3`"
        ),
        "starter_code": "def solve(n):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [1], "expected": 1},
            {"args": [2], "expected": 2},
            {"args": [3], "expected": 3},
            {"args": [5], "expected": 8},
        ],
        "reference_solution": (
            "def solve(n):\n"
            "    if n <= 2:\n"
            "        return n\n"
            "    a, b = 1, 2\n"
            "    for _ in range(3, n + 1):\n"
            "        a, b = b, a + b\n"
            "    return b\n"
        ),
    },
    "house-robber": {
        "description": (
            "Given non-negative cash amounts in adjacent houses `nums`, return the maximum "
            "total you can collect without picking two adjacent indices.\n\n"
            "Example: `nums = [2, 7, 9, 3, 1]` -> `12`"
        ),
        "starter_code": "def solve(nums):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[1, 2, 3, 1]], "expected": 4},
            {"args": [[2, 7, 9, 3, 1]], "expected": 12},
            {"args": [[]], "expected": 0},
            {"args": [[5]], "expected": 5},
        ],
        "reference_solution": (
            "def solve(nums):\n"
            "    prev2 = prev1 = 0\n"
            "    for x in nums:\n"
            "        prev2, prev1 = prev1, max(prev1, prev2 + x)\n"
            "    return prev1\n"
        ),
    },
    "coin-change": {
        "description": (
            "Given coin denominations `coins` and target `amount`, return the fewest "
            "coins needed to make `amount`, or `-1` if impossible.\n\n"
            "Example: `coins = [1, 2, 5], amount = 11` -> `3`"
        ),
        "starter_code": "def solve(coins, amount):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[1, 2, 5], 11], "expected": 3},
            {"args": [[2], 3], "expected": -1},
            {"args": [[1], 0], "expected": 0},
            {"args": [[1, 3, 4], 6], "expected": 2},
        ],
        "reference_solution": (
            "def solve(coins, amount):\n"
            "    dp = [amount + 1] * (amount + 1)\n"
            "    dp[0] = 0\n"
            "    for a in range(1, amount + 1):\n"
            "        for c in coins:\n"
            "            if c <= a:\n"
            "                dp[a] = min(dp[a], 1 + dp[a - c])\n"
            "    return dp[amount] if dp[amount] <= amount else -1\n"
        ),
    },
    "longest-substring-without-repeating-characters": {
        "description": (
            "Return the length of the longest contiguous substring of `s` with all unique characters.\n\n"
            "Example: `s = 'abcabcbb'` -> `3`"
        ),
        "starter_code": "def solve(s):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": ["abcabcbb"], "expected": 3},
            {"args": ["bbbbb"], "expected": 1},
            {"args": ["pwwkew"], "expected": 3},
            {"args": [""], "expected": 0},
        ],
        "reference_solution": (
            "def solve(s):\n"
            "    seen = {}\n"
            "    left = best = 0\n"
            "    for right, ch in enumerate(s):\n"
            "        if ch in seen and seen[ch] >= left:\n"
            "            left = seen[ch] + 1\n"
            "        seen[ch] = right\n"
            "        best = max(best, right - left + 1)\n"
            "    return best\n"
        ),
    },
    "merge-intervals": {
        "description": (
            "Given a list of `[start, end]` intervals, merge all overlapping intervals "
            "and return the sorted result.\n\n"
            "Example: `[[1,3],[2,6],[8,10],[15,18]]` -> `[[1,6],[8,10],[15,18]]`"
        ),
        "starter_code": "def solve(intervals):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[[1, 3], [2, 6], [8, 10], [15, 18]]], "expected": [[1, 6], [8, 10], [15, 18]]},
            {"args": [[[1, 4], [4, 5]]], "expected": [[1, 5]]},
            {"args": [[]], "expected": []},
        ],
        "reference_solution": (
            "def solve(intervals):\n"
            "    if not intervals:\n"
            "        return []\n"
            "    intervals = sorted(intervals)\n"
            "    merged = [intervals[0][:]]\n"
            "    for s, e in intervals[1:]:\n"
            "        if s <= merged[-1][1]:\n"
            "            merged[-1][1] = max(merged[-1][1], e)\n"
            "        else:\n"
            "            merged.append([s, e])\n"
            "    return merged\n"
        ),
    },
    "missing-number": {
        "description": (
            "Given `n` distinct numbers taken from `0..n`, return the single missing number.\n\n"
            "Example: `nums = [3, 0, 1]` -> `2`"
        ),
        "starter_code": "def solve(nums):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[3, 0, 1]], "expected": 2},
            {"args": [[0, 1]], "expected": 2},
            {"args": [[9, 6, 4, 2, 3, 5, 7, 0, 1]], "expected": 8},
        ],
        "reference_solution": (
            "def solve(nums):\n"
            "    n = len(nums)\n"
            "    return n * (n + 1) // 2 - sum(nums)\n"
        ),
    },
    "number-of-1-bits": {
        "description": (
            "Return the number of `1` bits in the binary representation of non-negative integer `n`.\n\n"
            "Example: `n = 11` (`1011`) -> `3`"
        ),
        "starter_code": "def solve(n):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [11], "expected": 3},
            {"args": [128], "expected": 1},
            {"args": [0], "expected": 0},
        ],
        "reference_solution": (
            "def solve(n):\n"
            "    count = 0\n"
            "    while n:\n"
            "        n &= n - 1\n"
            "        count += 1\n"
            "    return count\n"
        ),
    },
}

# Curated Blind 75 problem index (metadata + LeetCode links only)
BLIND_75_INDEX: list[tuple[str, str, str, str]] = [
    # (name, topic, difficulty, leetcode_slug)
    ("Two Sum", "Arrays & Hashing", "Easy", "two-sum"),
    ("Contains Duplicate", "Arrays & Hashing", "Easy", "contains-duplicate"),
    ("Valid Anagram", "Arrays & Hashing", "Easy", "valid-anagram"),
    ("Group Anagrams", "Arrays & Hashing", "Medium", "group-anagrams"),
    ("Top K Frequent Elements", "Arrays & Hashing", "Medium", "top-k-frequent-elements"),
    ("Product of Array Except Self", "Arrays & Hashing", "Medium", "product-of-array-except-self"),
    ("Longest Consecutive Sequence", "Arrays & Hashing", "Medium", "longest-consecutive-sequence"),
    ("Valid Palindrome", "Two Pointers", "Easy", "valid-palindrome"),
    ("3Sum", "Two Pointers", "Medium", "3sum"),
    ("Container With Most Water", "Two Pointers", "Medium", "container-with-most-water"),
    ("Best Time to Buy and Sell Stock", "Sliding Window", "Easy", "best-time-to-buy-and-sell-stock"),
    ("Longest Substring Without Repeating Characters", "Sliding Window", "Medium", "longest-substring-without-repeating-characters"),
    ("Longest Repeating Character Replacement", "Sliding Window", "Medium", "longest-repeating-character-replacement"),
    ("Minimum Window Substring", "Sliding Window", "Hard", "minimum-window-substring"),
    ("Valid Parentheses", "Stack", "Easy", "valid-parentheses"),
    ("Binary Search", "Binary Search", "Easy", "binary-search"),
    ("Find Minimum in Rotated Sorted Array", "Binary Search", "Medium", "find-minimum-in-rotated-sorted-array"),
    ("Search in Rotated Sorted Array", "Binary Search", "Medium", "search-in-rotated-sorted-array"),
    ("Reverse Linked List", "Linked List", "Easy", "reverse-linked-list"),
    ("Merge Two Sorted Lists", "Linked List", "Easy", "merge-two-sorted-lists"),
    ("Linked List Cycle", "Linked List", "Easy", "linked-list-cycle"),
    ("Reorder List", "Linked List", "Medium", "reorder-list"),
    ("Remove Nth Node From End of List", "Linked List", "Medium", "remove-nth-node-from-end-of-list"),
    ("Invert Binary Tree", "Trees", "Easy", "invert-binary-tree"),
    ("Maximum Depth of Binary Tree", "Trees", "Easy", "maximum-depth-of-binary-tree"),
    ("Same Tree", "Trees", "Easy", "same-tree"),
    ("Subtree of Another Tree", "Trees", "Easy", "subtree-of-another-tree"),
    ("Lowest Common Ancestor of a BST", "Trees", "Medium", "lowest-common-ancestor-of-a-binary-search-tree"),
    ("Binary Tree Level Order Traversal", "Trees", "Medium", "binary-tree-level-order-traversal"),
    ("Validate Binary Search Tree", "Trees", "Medium", "validate-binary-search-tree"),
    ("Kth Smallest Element in a BST", "Trees", "Medium", "kth-smallest-element-in-a-bst"),
    ("Implement Trie", "Tries", "Medium", "implement-trie-prefix-tree"),
    ("Combination Sum", "Backtracking", "Medium", "combination-sum"),
    ("Word Search", "Backtracking", "Medium", "word-search"),
    ("Number of Islands", "Graphs", "Medium", "number-of-islands"),
    ("Clone Graph", "Graphs", "Medium", "clone-graph"),
    ("Pacific Atlantic Water Flow", "Graphs", "Medium", "pacific-atlantic-water-flow"),
    ("Course Schedule", "Graphs", "Medium", "course-schedule"),
    ("Climbing Stairs", "Dynamic Programming", "Easy", "climbing-stairs"),
    ("House Robber", "Dynamic Programming", "Medium", "house-robber"),
    ("House Robber II", "Dynamic Programming", "Medium", "house-robber-ii"),
    ("Longest Palindromic Substring", "Dynamic Programming", "Medium", "longest-palindromic-substring"),
    ("Palindromic Substrings", "Dynamic Programming", "Medium", "palindromic-substrings"),
    ("Coin Change", "Dynamic Programming", "Medium", "coin-change"),
    ("Maximum Product Subarray", "Dynamic Programming", "Medium", "maximum-product-subarray"),
    ("Word Break", "Dynamic Programming", "Medium", "word-break"),
    ("Longest Increasing Subsequence", "Dynamic Programming", "Medium", "longest-increasing-subsequence"),
    ("Unique Paths", "Dynamic Programming", "Medium", "unique-paths"),
    ("Longest Common Subsequence", "Dynamic Programming", "Medium", "longest-common-subsequence"),
    ("Maximum Subarray", "Dynamic Programming", "Medium", "maximum-subarray"),
    ("Jump Game", "Greedy", "Medium", "jump-game"),
    ("Insert Interval", "Intervals", "Medium", "insert-interval"),
    ("Merge Intervals", "Intervals", "Medium", "merge-intervals"),
    ("Non-overlapping Intervals", "Intervals", "Medium", "non-overlapping-intervals"),
    ("Rotate Image", "Math & Geometry", "Medium", "rotate-image"),
    ("Spiral Matrix", "Math & Geometry", "Medium", "spiral-matrix"),
    ("Set Matrix Zeroes", "Math & Geometry", "Medium", "set-matrix-zeroes"),
    ("Number of 1 Bits", "Bit Manipulation", "Easy", "number-of-1-bits"),
    ("Counting Bits", "Bit Manipulation", "Easy", "counting-bits"),
    ("Missing Number", "Bit Manipulation", "Easy", "missing-number"),
]

# Curated beginner Codeforces index (metadata + official problemset URLs)
CODEFORCES_STARTER_INDEX: list[tuple[str, str, str, str]] = [
    # (name, topic, difficulty/rating, problemset_url)
    ("Watermelon", "Math & Implementation", "Easy (800)", "https://codeforces.com/problemset/problem/4/A"),
    ("Way Too Long Words", "Strings", "Easy (800)", "https://codeforces.com/problemset/problem/71/A"),
    ("Team", "Greedy", "Easy (800)", "https://codeforces.com/problemset/problem/231/A"),
    ("Bit++", "Implementation", "Easy (800)", "https://codeforces.com/problemset/problem/282/A"),
    ("Next Round", "Arrays & Hashing", "Easy (800)", "https://codeforces.com/problemset/problem/158/A"),
    ("Theatre Square", "Math", "Easy (1000)", "https://codeforces.com/problemset/problem/1/A"),
    ("Young Physicist", "Math & Implementation", "Easy (1000)", "https://codeforces.com/problemset/problem/69/A"),
    ("Dragons", "Greedy & Sorting", "Medium (1000)", "https://codeforces.com/problemset/problem/230/A"),
    ("Registration System", "Arrays & Hashing", "Medium (1300)", "https://codeforces.com/problemset/problem/4/C"),
    ("T-primes", "Math & Binary Search", "Medium (1300)", "https://codeforces.com/problemset/problem/230/B"),
]


def _slug_key(text: str) -> str:
    return "".join(ch for ch in text.lower() if ch.isalnum())


def build_curated_catalog() -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    idx = 0
    for name, topic, difficulty, slug in BLIND_75_INDEX:
        link = f"https://leetcode.com/problems/{slug}/"
        verified = VERIFIED_PROBLEMS.get(slug)
        items.append(
            {
                "order_index": idx,
                "name": name,
                "topic": topic,
                "difficulty": difficulty,
                "link": link,
                "source": "LeetCode",
                "sheet_tag": "Blind 75",
                "description": (
                    verified["description"]
                    if verified
                    else f"{name} ({topic}, {difficulty}) from the Blind 75 sheet on LeetCode.\n\nOpen the official problem link below to read the full statement and submit against LeetCode's judge, and use Breadcrumb's Hint Ladder / Paper Mode here while you solve."
                ),
                "starter_code": (
                    verified["starter_code"]
                    if verified
                    else "def solve(*args):\n    # Write or paste your solution here for hints & review\n    pass\n"
                ),
                "test_cases": verified["test_cases"] if verified else [],
                "reference_solution": verified["reference_solution"] if verified else "",
            }
        )
        idx += 1

    for name, topic, difficulty, link in CODEFORCES_STARTER_INDEX:
        items.append(
            {
                "order_index": idx,
                "name": name,
                "topic": topic,
                "difficulty": difficulty,
                "link": link,
                "source": "Codeforces",
                "sheet_tag": "Codeforces Starter",
                "description": (
                    f"{name} ({topic}, {difficulty}) on Codeforces.\n\n"
                    "Open the official Codeforces link below to view the full statement and judge tests, "
                    "and use Breadcrumb's Hint Ladder, Paper Mode, or Review Mode here while you work."
                ),
                "starter_code": "def solve(*args):\n    # Write or paste your solution here for hints & review\n    pass\n",
                "test_cases": [],
                "reference_solution": "",
            }
        )
        idx += 1
    return items


def find_verified_match(name: str, link: str = "") -> dict[str, Any] | None:
    """Matches an imported problem by LeetCode URL slug or normalized name."""
    lower_link = (link or "").lower()
    for slug, data in VERIFIED_PROBLEMS.items():
        if f"/problems/{slug}" in lower_link:
            return data
    norm_name = _slug_key(name)
    for slug, data in VERIFIED_PROBLEMS.items():
        if _slug_key(slug) == norm_name:
            return data
    return None


def detect_source_from_link(link: str) -> str:
    lower = (link or "").lower()
    if "leetcode.com" in lower:
        return "LeetCode"
    if "codeforces.com" in lower:
        return "Codeforces"
    if "geeksforgeeks.org" in lower:
        return "GeeksforGeeks"
    if "hackerrank.com" in lower:
        return "HackerRank"
    return "Custom"

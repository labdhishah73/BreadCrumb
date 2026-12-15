import json

from sqlalchemy.orm import Session

from app.models import Problem

STARTER_PROBLEMS = [
    {
        "order_index": 0,
        "name": "Two Sum",
        "topic": "Arrays & Hashing",
        "difficulty": "Easy",
        "link": "https://leetcode.com/problems/two-sum/",
        "description": (
            "Given an array of integers `nums` and an integer `target`, return the indices "
            "of the two numbers such that they add up to `target`.\n\n"
            "You may assume each input has exactly one solution, and you may not use the same element twice.\n\n"
            "Example:\n`nums = [2, 7, 11, 15], target = 9` -> `[0, 1]`"
        ),
        "starter_code": "def solve(nums, target):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[2, 7, 11, 15], 9], "expected": [0, 1]},
            {"args": [[3, 2, 4], 6], "expected": [1, 2]},
            {"args": [[3, 3], 6], "expected": [0, 1]},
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
    {
        "order_index": 1,
        "name": "Valid Parentheses",
        "topic": "Stack",
        "difficulty": "Easy",
        "link": "https://leetcode.com/problems/valid-parentheses/",
        "description": (
            "Given a string `s` containing just the characters `'('`, `')'`, `'{'`, `'}'`, `'['` and `']'`, "
            "determine if the input string is valid.\n\n"
            "Open brackets must be closed by the same type of brackets and in the correct order."
        ),
        "starter_code": "def solve(s):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": ["()"], "expected": True},
            {"args": ["()[]{}"], "expected": True},
            {"args": ["(]"], "expected": False},
            {"args": ["([)]"], "expected": False},
            {"args": [""], "expected": True},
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
    {
        "order_index": 2,
        "name": "Best Time to Buy and Sell Stock",
        "topic": "Sliding Window",
        "difficulty": "Easy",
        "link": "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/",
        "description": (
            "Given an array `prices` where `prices[i]` is the price of a stock on day `i`, "
            "return the maximum profit you can achieve from one buy and one sell. "
            "If no profit is possible, return `0`."
        ),
        "starter_code": "def solve(prices):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[7, 1, 5, 3, 6, 4]], "expected": 5},
            {"args": [[7, 6, 4, 3, 1]], "expected": 0},
            {"args": [[]], "expected": 0},
        ],
        "reference_solution": (
            "def solve(prices):\n"
            "    min_price = float('inf')\n"
            "    best = 0\n"
            "    for p in prices:\n"
            "        min_price = min(min_price, p)\n"
            "        best = max(best, p - min_price)\n"
            "    return best\n"
        ),
    },
    {
        "order_index": 3,
        "name": "Binary Search",
        "topic": "Binary Search",
        "difficulty": "Easy",
        "link": "https://leetcode.com/problems/binary-search/",
        "description": (
            "Given a sorted array of integers `nums` and an integer `target`, "
            "return the index of `target` if it exists, or `-1` otherwise. "
            "Your algorithm should run in O(log n) time."
        ),
        "starter_code": "def solve(nums, target):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[-1, 0, 3, 5, 9, 12], 9], "expected": 4},
            {"args": [[-1, 0, 3, 5, 9, 12], 2], "expected": -1},
            {"args": [[], 5], "expected": -1},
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
    {
        "order_index": 4,
        "name": "Maximum Subarray",
        "topic": "Dynamic Programming",
        "difficulty": "Medium",
        "link": "https://leetcode.com/problems/maximum-subarray/",
        "description": (
            "Given an integer array `nums`, find the contiguous subarray with the largest sum "
            "and return its sum."
        ),
        "starter_code": "def solve(nums):\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"args": [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], "expected": 6},
            {"args": [[1]], "expected": 1},
            {"args": [[-5, -2, -9]], "expected": -2},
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
]


def seed_starter_problems(db: Session) -> None:
    existing = db.query(Problem).filter(Problem.sheet_id.is_(None)).count()
    if existing > 0:
        return
    for item in STARTER_PROBLEMS:
        db.add(
            Problem(
                sheet_id=None,
                order_index=item["order_index"],
                name=item["name"],
                topic=item["topic"],
                difficulty=item["difficulty"],
                link=item["link"],
                topic_guessed=False,
                description=item["description"],
                starter_code=item["starter_code"],
                test_cases_json=json.dumps(item["test_cases"]),
                reference_solution=item["reference_solution"],
            )
        )
    db.commit()

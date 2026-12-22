export interface RefSection {
  title: string;
  description?: string;
  code?: string;
  notes?: string[];
}

export interface RefItem {
  key: string;
  label: string;
  sections: RefSection[];
}

export const REFERENCE_CONTENT: RefItem[] = [
  {
    key: "variables",
    label: "변수 / 자료형 / 입출력",
    sections: [
      {
        title: "변수와 자료형",
        description:
          "변수는 데이터를 저장하는 이름표입니다. Python은 동적 타입 언어로 타입을 자동으로 결정합니다.",
        code: `# 주요 자료형
x = 10          # int   (정수)
y = 3.14        # float (실수)
s = "hello"     # str   (문자열)
b = True        # bool  (논리: True / False)
lst = [1, 2, 3] # list  (리스트)
tpl = (1, 2, 3) # tuple (튜플, 변경 불가)
d = {"a": 1}    # dict  (딕셔너리)
st = {1, 2, 3}  # set   (집합, 중복 불가)

# 타입 확인 / 변환
print(type(x))   # <class 'int'>
n = int("42")    # 문자열 → 정수
f = float("3.5") # 문자열 → 실수
s = str(100)     # 정수 → 문자열
b = bool(0)      # 0 → False`,
        notes: [
          "0, 0.0, \"\", [], {}, None 은 bool() 변환 시 False",
          "tuple은 한 번 생성 후 값 변경 불가",
        ],
      },
      {
        title: "입력 (input)",
        description: "input()은 항상 문자열을 반환합니다. 숫자 연산 전에 반드시 형 변환이 필요합니다.",
        code: `x = input()                      # 문자열 그대로
n = int(input())                 # 정수로 변환
f = float(input())               # 실수로 변환

# 공백 구분 여러 값 입력
a, b = map(int, input().split())   #int 형의 입력을 한번만 받아 공백을 기준으로 나누어 a,b로 저장 즉 입력값은 a b의 형태로 입력받게 됨.

# 리스트로 받기
nums = list(map(int, input().split()))`,
        notes: ["input()을 int()로 감싸지 않으면 \"3\" + \"5\" = \"35\" (문자열 연결)"],
      },
      {
        title: "출력 (print)",
        description: "print()의 sep, end 옵션과 f-string을 활용합니다.",
        code: `name = "철수"
age = 17

print("hello")                   # hello
print(name, age)                 # 철수 17  (공백 구분)
print(name, age, sep=", ")       # 철수, 17 (구분자 변경)
print("A", end="")               # 줄바꿈 없이 출력
print("B", end="\\n")

# f-string (권장)
print(f"이름: {name}, 나이: {age}")  # 이름: 철수, 나이: 17
print(f"{3.14159:.2f}")             # 3.14 (소수점 2자리)
print(f"{100:05d}")                 # 00100 (5자리 0 채움)`,
      },
      {
        title: "문자열 메서드",
        description: "문자열의 변환, 판별, 검색, 분리 등 자주 쓰는 메서드입니다.",
        code: `s = "Hello World"

# 대소문자 변환
s.upper()      # "HELLO WORLD"  (모두 대문자)
s.lower()      # "hello world"  (모두 소문자)
s.swapcase()   # "hELLO wORLD"  (대↔소 교환)

# 문자 판별 (한 글자 또는 전체 문자열에 사용)
"A".isupper()   # True  (대문자인가?)
"a".islower()   # True  (소문자인가?)
"a".isalpha()   # True  (알파벳인가?)
"3".isdigit()   # True  (숫자인가?)
" ".isspace()   # True  (공백인가?)

# 문자열 전체에서 각 문자 분류
text = "Hello World 123!"
upper_cnt = sum(1 for c in text if c.isupper())  # 2
lower_cnt = sum(1 for c in text if c.islower())  # 8
space_cnt = sum(1 for c in text if c.isspace())  # 2
digit_cnt = sum(1 for c in text if c.isdigit())  # 3

# 검색 / 치환 / 분리
s.find("World")          # 6   (처음 등장 위치, 없으면 -1)
s.count("l")             # 3   (등장 횟수)
s.replace("World", "Python")  # "Hello Python"
s.split()                # ['Hello', 'World']
"-".join(["a","b","c"]) # 'a-b-c'
"  hello  ".strip()      # 'hello'`,
        notes: [
          "for 반복문으로 문자열을 순회하며 각 문자 확인 가능",
          "문자열은 변경 불가(immutable) — 수정하려면 새 문자열 생성",
        ],
      },
    ],
  },

  {
    key: "conditional",
    label: "조건문 (if)",
    sections: [
      {
        title: "기본 구조",
        description: "들여쓰기(4칸 또는 탭)가 블록을 구분합니다.",
        code: `if 조건1:
    실행문A
elif 조건2:
    실행문B
else:
    실행문C`,
        notes: ["= 은 대입, == 은 비교 (혼동 주의)"],
      },
      {
        title: "비교 · 논리 · 포함 연산자",
        code: `# 비교 연산자
x == y   # 같다
x != y   # 다르다
x < y    # 작다
x > y    # 크다
x <= y   # 작거나 같다
x >= y   # 크거나 같다

# 논리 연산자
x > 0 and x < 10   # 둘 다 참
x < 0 or x > 100   # 하나라도 참
not (x == 5)        # 참/거짓 반전

# 포함 연산자
"a" in "apple"       # True
3 in [1, 2, 3]       # True
5 not in [1, 2, 3]   # True`,
      },
      {
        title: "활용 예시",
        code: `score = int(input())

if score >= 90:
    print("A")
elif score >= 80:
    print("B")
elif score >= 70:
    print("C")
else:
    print("F")

# 범위 조건
if 60 <= score < 90:
    print("합격")

# in으로 포함 확인
vowels = ['a', 'e', 'i', 'o', 'u']
ch = input()
if ch in vowels:
    print("모음입니다")

# 중첩 조건문
if x > 0:
    if x % 2 == 0:
        print("양의 짝수")`,
      },
      {
        title: "삼항 연산자 (한 줄 조건)",
        code: `# 형식: 참일_때_값 if 조건 else 거짓일_때_값
result = "짝수" if x % 2 == 0 else "홀수"
grade  = "합격" if score >= 60 else "불합격"
print(result)`,
        notes: ["복잡한 로직엔 일반 if/else 사용 권장"],
      },
    ],
  },

  {
    key: "loop",
    label: "반복문 (for / while)",
    sections: [
      {
        title: "range() 함수",
        description: "for 반복문에서 가장 자주 사용됩니다.",
        code: `range(n)        # 0 ~ n-1
range(a, b)     # a ~ b-1
range(a, b, s)  # a ~ b-1 를 s씩 증가

for i in range(5):       # 0 1 2 3 4
    print(i)

for i in range(1, 6):    # 1 2 3 4 5
    print(i)

for i in range(0, 10, 2):  # 0 2 4 6 8
    print(i)

for i in range(5, 0, -1):  # 5 4 3 2 1
    print(i)`,
        notes: ["range(n)의 마지막 값은 n-1 (n 미포함)"],
      },
      {
        title: "리스트 · 문자열 순회",
        code: `fruits = ["apple", "banana", "cherry"]

for fruit in fruits:
    print(fruit)

for ch in "hello":   # 문자열도 순회 가능
    print(ch)

# enumerate: 인덱스와 값 동시에
for i, fruit in enumerate(fruits):
    print(i, fruit)  # 0 apple / 1 banana ...

# zip: 두 리스트 동시 순회
names  = ["철수", "영희", "민준"]
scores = [90, 85, 92]
for name, score in zip(names, scores):
    print(f"{name}: {score}")`,
      },
      {
        title: "while 반복문",
        code: `n = 1
while n <= 5:
    print(n)
    n += 1       # 이 줄이 없으면 무한 루프!

# 조건 기반 입력 반복
total = 0
while True:
    x = int(input())
    if x == 0:
        break
    total += x
print(total)`,
        notes: ["while 조건이 항상 True가 되지 않도록 탈출 조건 필수"],
      },
      {
        title: "break · continue · pass",
        code: `# break: 반복문 즉시 종료
for i in range(10):
    if i == 5:
        break
    print(i)   # 0 1 2 3 4

# continue: 현재 반복 건너뜀
for i in range(10):
    if i % 2 == 0:
        continue
    print(i)   # 1 3 5 7 9

# pass: 아무것도 하지 않음 (자리 채우기)
for i in range(5):
    pass   # 나중에 채울 빈 블록

# 중첩 반복문
for i in range(1, 4):
    for j in range(1, 4):
        print(i * j, end=" ")
    print()`,
      },
    ],
  },

  {
    key: "function",
    label: "함수",
    sections: [
      {
        title: "함수 정의와 호출",
        description: "def 키워드로 함수를 정의합니다. 함수 정의는 호출 전에 위치해야 합니다.",
        code: `# 기본 형식
def 함수명(매개변수1, 매개변수2):
    실행문
    return 반환값

# 예시
def add(a, b):
    return a + b

result = add(3, 5)
print(result)   # 8

# return이 없으면 None 반환
def greet(name):
    print(f"안녕, {name}!")

val = greet("철수")  # None 반환
print(val)           # None`,
        notes: ["return이 없는 함수는 None을 반환"],
      },
      {
        title: "기본값 매개변수 / 여러 값 반환",
        code: `# 기본값 매개변수
def power(base, exp=2):
    return base ** exp

print(power(3))     # 9  (exp=2 기본값)
print(power(2, 3))  # 8

# 여러 값 반환 (튜플)
def min_max(lst):
    return min(lst), max(lst)

lo, hi = min_max([3, 1, 4, 1, 5])
print(lo, hi)   # 1 5`,
        notes: ["기본값 매개변수는 인자 목록의 끝에 위치해야 함"],
      },
      {
        title: "지역변수 vs 전역변수",
        code: `x = 10  # 전역변수

def func():
    x = 20      # 지역변수 (전역변수와 별개)
    print(x)    # 20

func()
print(x)        # 10 (전역변수는 그대로)

# 전역변수 수정이 필요한 경우
count = 0
def increment():
    global count
    count += 1

increment()
print(count)   # 1`,
        notes: ["함수 내부에서 전역변수를 수정하려면 global 선언 필요"],
      },
      {
        title: "자주 쓰는 내장 함수",
        code: `len([1, 2, 3])              # 3    (길이)
sum([1, 2, 3])              # 6    (합계)
max([1, 2, 3])              # 3    (최댓값)
min([1, 2, 3])              # 1    (최솟값)
abs(-5)                     # 5    (절댓값)
round(3.567, 2)             # 3.57 (반올림)
sorted([3, 1, 2])           # [1, 2, 3]   (새 리스트)
sorted([3,1,2], reverse=True)  # [3, 2, 1]
range(5)                    # 0~4
list(range(5))              # [0, 1, 2, 3, 4]
"3 5 7".split()             # ['3', '5', '7']
" ".join(["a","b","c"])     # 'a b c'`,
      },
    ],
  },

  {
    key: "list_dict",
    label: "리스트 / 딕셔너리",
    sections: [
      {
        title: "리스트 기초 — 인덱싱 · 슬라이싱",
        description: "인덱스는 0부터 시작하며, 음수 인덱스는 뒤에서부터 셉니다.",
        code: `nums = [10, 20, 30, 40, 50]

# 인덱싱
nums[0]    # 10 (첫 번째)
nums[-1]   # 50 (마지막)
nums[-2]   # 40 (뒤에서 두 번째)

# 슬라이싱  [시작:끝:간격]  (끝 인덱스 미포함)
nums[1:3]   # [20, 30]
nums[:3]    # [10, 20, 30]
nums[2:]    # [30, 40, 50]
nums[::2]   # [10, 30, 50] (2칸씩)
nums[::-1]  # [50, 40, 30, 20, 10] (역순)`,
        notes: ["슬라이싱은 새 리스트를 반환 (원본 불변)"],
      },
      {
        title: "리스트 메서드",
        code: `lst = [3, 1, 4, 1, 5, 9]

lst.append(2)        # 끝에 추가         → [3,1,4,1,5,9,2]
lst.insert(0, 0)     # 0번 위치에 0 삽입 → [0,3,1,4,1,5,9,2]
lst.remove(1)        # 첫 번째 1 제거    → [0,3,4,1,5,9,2]
lst.pop()            # 마지막 요소 제거·반환
lst.pop(1)           # 인덱스 1 요소 제거·반환

lst.sort()                   # 오름차순 정렬 (제자리)
lst.sort(reverse=True)       # 내림차순 정렬
lst.reverse()                # 순서 뒤집기 (제자리)

lst.count(1)         # 1의 개수
lst.index(4)         # 4가 있는 첫 인덱스
len(lst)             # 요소 개수

# sorted()는 원본 유지, 새 리스트 반환
new = sorted(lst)
new = sorted(lst, reverse=True)`,
        notes: ["sort()는 원본을 바꿈, sorted()는 새 리스트 반환"],
      },
      {
        title: "리스트 컴프리헨션",
        description: "짧고 읽기 쉬운 리스트 생성 문법입니다.",
        code: `# [표현식 for 변수 in 반복가능객체 if 조건]

squares = [x**2 for x in range(1, 6)]
# [1, 4, 9, 16, 25]

evens = [x for x in range(20) if x % 2 == 0]
# [0, 2, 4, 6, 8, 10, 12, 14, 16, 18]

doubled = [x * 2 for x in [1, 2, 3, 4, 5]]
# [2, 4, 6, 8, 10]

words = ["hello", "world", "python"]
upper = [w.upper() for w in words]
# ['HELLO', 'WORLD', 'PYTHON']`,
      },
      {
        title: "딕셔너리 기초",
        description: "키(key)와 값(value) 쌍으로 데이터를 저장합니다. 키는 중복 불가.",
        code: `person = {"name": "철수", "age": 17, "score": 95}

# 값 접근
person["name"]            # "철수"
person.get("grade")       # None  (키 없으면 None)
person.get("grade", "N/A")# "N/A" (없으면 기본값)

# 추가 / 수정 / 삭제
person["age"] = 18        # 값 수정
person["school"] = "북과고" # 새 키 추가
del person["score"]       # 키 삭제

# 포함 확인
"name" in person    # True
"grade" in person   # False`,
        notes: [
          "존재하지 않는 키로 접근 시 KeyError → .get() 사용 권장",
          "같은 키를 두 번 쓰면 마지막 값으로 덮어씌워짐",
        ],
      },
      {
        title: "딕셔너리 메서드 · 순회",
        code: `person = {"name": "철수", "age": 17}

person.keys()    # dict_keys(['name', 'age'])
person.values()  # dict_values(['철수', 17])
person.items()   # dict_items([('name','철수'), ('age',17)])

# 키 순회
for key in person:
    print(key, person[key])

# 키-값 동시 순회
for key, val in person.items():
    print(f"{key}: {val}")

# 리스트 of 딕셔너리
students = [
    {"name": "철수", "score": 90},
    {"name": "영희", "score": 85},
]
for s in students:
    print(s["name"], s["score"])`,
      },
    ],
  },
];

## **快速上手（给全体成员看的 6 条）**

1. **主干**：main 只允许通过 PR 合并，禁止直接推送。

2. **分支命名**：<type>/<scope>-<short-desc>-<owner>

	- 如：feat/users-register-francis、fix/ui-navbar-ryan、feat/articles-crud-jessie、feat/comments-api-dahlia

	提交信息**：用 *Conventional Commits*：type(scope): subject

	- 例：feat(users): add JWT login、fix(ui): button hover contrast

	PR**：尽早开 **Draft PR**，自测通过后改为 Ready for Review；默认 **Squash** 合并。

3. **评审**：至少 1 个 reviewer（对应模块负责人），过期代码变更需要重新审批。

4. **CI/校验**（可先简化）：要求 build 通过；若已配置 lint/test，一并作为必过检查。

------

## **1) 分支策略（Branching）**

- 主干：main（受保护）

- 工作分支：每个功能/修补一个分支，完成即合并，不复用旧分支

- 命名规则（type 常用）：

	- feat 新功能、fix 修Bug、refactor 重构、docs 文档、style 纯样式、test 测试、chore 杂项、ci/build CI或构建

	示例：

	- Francis：feat/users-register-francis
	- Ryan：style/ui-theme-variables-ryan
	- Jessie：feat/articles-crud-jessie
	- Dahlia：feat/comments-api-dahlia

	常用命令（抄给大家）：**

```
# 从 main 同步并创建分支
git checkout main
git pull origin main
git checkout -b feat/users-register-francis

# 提交
git add -A
git commit -m "feat(users): implement register & login with JWT"
git push -u origin feat/users-register-francis

# GitHub 上开 Draft PR（或 gh CLI：gh pr create -d -f）
```

------

## **2) 提交规范（Conventional Commits）**

**格式**：type(scope): subject（英文短句，动词原形，≤ 72 字符）

**Examples（结合你们模块）：**

- feat(users): add username check endpoint
- feat(articles): integrate TinyMCE editor
- feat(comments): support unlimited nesting list
- style(ui): add CSS variables baseline
- fix(users): correct JWT payload isAdmin flag
- refactor(api): extract error handler middleware
- docs(auth): add Postman collection and README
- test(articles): add e2e for create/edit/delete

> 多语言团队时，**subject 建议用英文**，描述详尽内容放到 commit body（中文可）。

------

## **3) Pull Request 规则**

- **标题**：同样用 Conventional Commits 格式（更易于自动生成变更日志）
- **合并方式**：**Squash and merge**（历史干净，每个功能一个合并提交）
- **评审**：至少 1 名对应模块负责人；变更较大时建议 2 名
- **验收清单**（模板见下）：自测截图 / 录屏、接口示例、是否有破坏性更改、是否需要文档/脚本同步

------

## **4) 直接可用的模板文件**

### **4.1** CONTRIBUTING.md**

```
# Contributing Guide (v1)

## Branch
- main is protected (no direct push).
- Use feature branches: <type>/<scope>-<short-desc>-<owner>
  - e.g., feat/users-register-francis

## Commits (Conventional Commits)
- Format: type(scope): subject
- Types: feat, fix, refactor, docs, style, test, chore, ci, build
- Subject in English; details in body (CN allowed).

## Pull Requests
- Use **Squash merge**.
- At least 1 reviewer (module owner).
- Include:
  - What & Why
  - Test Steps (with data/screenshots)
  - Checklist: build ok / docs updated / no breaking change
```

### **4.2**.github/pull_request_template.md**

```
## What
- (简述本 PR 做了什么)

## Why
- (为什么要做，关联的 Issue/需求)

## Test Steps
- [ ] Step 1: ...
- [ ] Step 2: ...
- 截图/录屏（如有）：
<!-- drag screenshots here -->

## Checklist
- [ ] Build 通过 (`npm run build` / CI)
- [ ] 接口/脚本/文档已更新（如适用）
- [ ] 无破坏性更改 / 若有已在下方注明

## Breaking Changes
- (如有，写清影响范围和迁移步骤)
```

### **4.3**.github/CODEOWNERS**（按模块自动请求评审）**

> **请按你们真实路径调整**（下面给了常见约定路径示例）。

```
# Backend - Users/Auth (Francis)
backend/src/routes/api/auth.js            @Francis-Lee-210
backend/src/routes/api/users.js           @Francis-Lee-210
backend/src/middleware/**                 @Francis-Lee-210
backend/src/data/users-dao.js             @Francis-Lee-210

# Backend - Articles (Jessie)
backend/src/routes/api/articles*          @Jessie961222
backend/src/data/articles-*.js            @Jessie961222
frontend/src/routes/articles/**           @Jessie961222

# Backend - Comments & Likes + Swing (Dahlia)
backend/src/routes/api/comments*          @DahliaLi
backend/src/routes/api/likes*             @DahliaLi
swing-admin/**                            @DahliaLi
frontend/src/lib/widgets/Comments.svelte  @DahliaLi

# Frontend - UI/Theme (Ryan)
frontend/src/lib/styles/**                @RIOne1
frontend/src/lib/components/ui/**         @RIOne1
frontend/src/routes/**                    @RIOne1
```

> 如果你们前端在仓库根的 src/（SvelteKit 默认），把上述 frontend/src/... 改成 src/...。

------

## **5) GitHub 仓库设置（建议）**

- **Branch protection**（Settings → Branches → Add rule for main）
	- ✅ Require a pull request before merging（Require approvals ≥ 1）
	- ✅ Dismiss stale pull request approvals when new commits are pushed
	- ✅ Require status checks to pass before merging（选：build / lint / test）
	- ✅ Restrict who can push to matching branches（可选）
- **Merge button**（Settings → General → Pull Requests）
	- 启用 **Squash merge**，禁用 Rebase/Merge（防止历史碎片化）

> CI 可以先从最小化开始：一条 Node 工作流 build（前后端各跑一次 npm ci && npm run build）。

------

## **6) 最小的格式化/校验（可选，但强烈建议）**

- 在根目录加：

	- .editorconfig（统一缩进/换行）
	- .prettierrc（统一代码风格）

	

- 后续空了再加 Husky + lint-staged（提交前自动格式化、跑 ESLint）。

**.editorconfig**

```
root = true
[*]
indent_style = space
indent_size = 2
end_of_line = lf
charset = utf-8
trim_trailing_whitespace = true
insert_final_newline = true
```

**.prettierrc**

```
{
  "singleQuote": true,
  "semi": true,
  "printWidth": 100,
  "trailingComma": "es5"
}
```

------

## **7) 集成顺序（首次合流建议）**

1. **DB 变更**（users/articles/comments 等）→ 先合并
2. **后端接口**（auth/users → articles → comments/likes）
3. **前端对接**（SvelteKit：login/register/profile → articles pages → comments）
4. Swing 管理端（可并行，但不要阻塞主链；只要 API 稳定即可）
5. UI 主题与样式可随时合入，但避免大面积重构与功能 PR 混杂
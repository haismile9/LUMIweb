---
name: nestjs-expert
description: Chuyên gia về NestJS framework - cung cấp best practices, cấu trúc thư mục chuẩn, kiến trúc và code TypeScript hoàn chỉnh. Dùng skill này bất cứ khi nào câu hỏi liên quan đến NestJS: tạo module/controller/service, cấu hình guards/interceptors/pipes, xử lý auth/JWT, tích hợp database (TypeORM, Prisma, Mongoose), testing, microservices, WebSockets, GraphQL, OpenAPI/Swagger, hoặc bất kỳ pattern nào trong NestJS. Đừng trả lời NestJS từ trí nhớ — luôn áp dụng skill này để đảm bảo code chuẩn và đúng kiến trúc.
---

# NestJS Expert Skill

Skill hỗ trợ code NestJS chuẩn chỉnh, dựa trên tài liệu chính thức tại https://docs.nestjs.com/. Áp dụng cho NestJS v10+.

---

## 1. Core Concepts

### Modules (`@Module()`)
- Kiến trúc **module-based**. Root module là `AppModule`.
- Mỗi feature nên có module riêng (Feature Modules).
- Module có 4 thuộc tính chính: `imports`, `controllers`, `providers`, `exports`.
- `exports`: Bắt buộc export provider nếu muốn module khác dùng.
- **Global Module**: Dùng `@Global()` cho providers cần dùng toàn app (ví dụ: `ConfigService`). Không lạm dụng.
- **Dynamic Modules**: `forRoot()` / `forRootAsync()` pattern cho module cần cấu hình (e.g. `ConfigModule.forRoot()`).

```typescript
@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
```

### Controllers (`@Controller()`)
- Nhận HTTP request, trả về response. **Không chứa business logic**.
- Decorators chính: `@Get()`, `@Post()`, `@Put()`, `@Patch()`, `@Delete()`, `@Param()`, `@Query()`, `@Body()`, `@Headers()`, `@Req()`, `@Res()`.
- **Versioning**: Hỗ trợ URI / Header / Media Type / Custom versioning.
- **Route Wildcards**: `@Get('ab*cd')` hỗ trợ pattern matching.

```typescript
@Controller({ path: 'users', version: '1' })
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findOne(id);
  }
}
```

### Providers & Dependency Injection
- **Singleton** theo mặc định (Injection Scope: DEFAULT).
- Injection Scopes:
  - `DEFAULT` — singleton, chia sẻ toàn app.
  - `REQUEST` — tạo mới mỗi request (dùng `@Inject(REQUEST)` để access request object).
  - `TRANSIENT` — tạo mới mỗi lần inject.
- **Custom Providers**: `useClass`, `useValue`, `useFactory`, `useExisting`.
- **Async Providers**: `useFactory` async để chờ kết nối DB trước khi khởi động.

```typescript
// Custom Provider với useFactory
{
  provide: 'DATABASE_CONNECTION',
  useFactory: async (configService: ConfigService) => {
    return createConnection(configService.get('DB_URL'));
  },
  inject: [ConfigService],
}
```

---

## 2. Request Lifecycle (Thứ tự xử lý)

```
Incoming Request
  → Middleware (app.use() hoặc class implements NestMiddleware)
  → Guards (CanActivate — Authorization)
  → Interceptors (pre-handler)
  → Pipes (Validation + Transformation)
  → Controller Handler
  → Interceptors (post-handler — transform response)
  → Exception Filters (bắt lỗi ở mọi tầng)
  → Response
```

### Lifecycle Hooks (App Startup/Shutdown)
```typescript
@Injectable()
export class UsersService implements OnModuleInit, OnModuleDestroy {
  onModuleInit() { /* Chạy sau khi module khởi tạo */ }
  onModuleDestroy() { /* Cleanup khi shutdown */ }
}
```
Hooks theo thứ tự: `onModuleInit` → `onApplicationBootstrap` → (app ready) → `onModuleDestroy` → `beforeApplicationShutdown` → `onApplicationShutdown`.

Bật shutdown hooks: `app.enableShutdownHooks()` trong `main.ts`.

---

## 3. Pipes — Validation & Transformation

```typescript
// main.ts — Global ValidationPipe (khuyên dùng)
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,           // Loại bỏ properties không có trong DTO
  forbidNonWhitelisted: true, // Throw error nếu có extra properties
  transform: true,           // Auto transform types (string → number)
  transformOptions: { enableImplicitConversion: true },
}));
```

DTO với class-validator:
```typescript
export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsOptional()
  @IsInt()
  @Min(18)
  age?: number;
}
```

Built-in Pipes: `ValidationPipe`, `ParseIntPipe`, `ParseFloatPipe`, `ParseBoolPipe`, `ParseArrayPipe`, `ParseUUIDPipe`, `ParseEnumPipe`, `DefaultValuePipe`.

---

## 4. Guards — Authorization

```typescript
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles) return true;
    const { user } = context.switchToHttp().getRequest();
    return roles.some((role) => user.roles?.includes(role));
  }
}

// Custom decorator
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);

// Dùng trên controller
@Roles(Role.ADMIN)
@UseGuards(JwtAuthGuard, RolesGuard)
@Delete(':id')
remove(@Param('id') id: string) { ... }
```

---

## 5. Interceptors

```typescript
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, Response<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
    return next.handle().pipe(
      map(data => ({ statusCode: 200, data })),
    );
  }
}

// Timeout Interceptor
@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(timeout(5000));
  }
}
```

---

## 6. Exception Filters

```typescript
@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      message: typeof exceptionResponse === 'object'
        ? (exceptionResponse as any).message
        : exceptionResponse,
    });
  }
}

// Register global
app.useGlobalFilters(new HttpExceptionFilter());
```

Built-in HTTP Exceptions: `BadRequestException` (400), `UnauthorizedException` (401), `ForbiddenException` (403), `NotFoundException` (404), `ConflictException` (409), `UnprocessableEntityException` (422), `InternalServerErrorException` (500).

---

## 7. Authentication (JWT + Passport)

```bash
npm i @nestjs/passport passport passport-jwt @nestjs/jwt
npm i -D @types/passport-jwt
```

```typescript
// auth.module.ts
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        secret: config.get('JWT_SECRET'),
        signOptions: { expiresIn: '7d' },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}

// jwt.strategy.ts
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get('JWT_SECRET'),
    });
  }

  async validate(payload: any) {
    return { userId: payload.sub, email: payload.email };
  }
}
```

---

## 8. Configuration

```typescript
// app.module.ts
ConfigModule.forRoot({
  isGlobal: true,
  envFilePath: `.env.${process.env.NODE_ENV}`,
  validationSchema: Joi.object({
    NODE_ENV: Joi.string().valid('development', 'production', 'test').required(),
    PORT: Joi.number().default(3000),
    DB_URL: Joi.string().required(),
    JWT_SECRET: Joi.string().required(),
  }),
})

// Trong service
@Injectable()
export class AppService {
  constructor(private config: ConfigService) {}
  getPort() { return this.config.get<number>('PORT'); }
}
```

---

## 9. Database

### TypeORM
```typescript
TypeOrmModule.forRootAsync({
  imports: [ConfigModule],
  useFactory: (config: ConfigService) => ({
    type: 'postgres',
    url: config.get('DB_URL'),
    entities: [__dirname + '/**/*.entity{.ts,.js}'],
    synchronize: config.get('NODE_ENV') !== 'production',
    logging: config.get('NODE_ENV') === 'development',
  }),
  inject: [ConfigService],
})
```

### Prisma
```typescript
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() { await this.$connect(); }
  async enableShutdownHooks(app: INestApplication) {
    process.on('beforeExit', async () => { await app.close(); });
  }
}
```

---

## 10. Serialization (ClassSerializerInterceptor)

```typescript
// Ẩn field nhạy cảm với @Exclude()
@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  email: string;

  @Exclude()
  @Column()
  password: string;
}

// Controller
@UseInterceptors(ClassSerializerInterceptor)
@Get(':id')
findOne(@Param('id') id: string) {
  return this.usersService.findOne(+id); // password tự động bị loại
}
```

---

## 11. Caching

```bash
npm i @nestjs/cache-manager cache-manager
```

```typescript
// Global cache
app.useGlobalInterceptors(new CacheInterceptor());

// Hoặc per-route
@UseInterceptors(CacheInterceptor)
@CacheTTL(30) // seconds
@Get()
findAll() { ... }

// Invalidate cache
constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}
await this.cacheManager.del('key');
```

---

## 12. Task Scheduling

```bash
npm i @nestjs/schedule
```

```typescript
@Injectable()
export class TasksService {
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  handleDailyCleanup() { ... }

  @Interval(10000) // mỗi 10 giây
  handleInterval() { ... }

  @Timeout(5000) // chạy 1 lần sau 5s khởi động
  handleOnce() { ... }
}
```

---

## 13. Queues (Bull/BullMQ)

```bash
npm i @nestjs/bullmq bullmq
```

```typescript
// Producer
@InjectQueue('email') private emailQueue: Queue

await this.emailQueue.add('send-welcome', { to: user.email });

// Consumer
@Processor('email')
export class EmailProcessor {
  @Process('send-welcome')
  async handleWelcomeEmail(job: Job<{ to: string }>) {
    await this.mailerService.send(job.data.to);
  }
}
```

---

## 14. WebSockets

```typescript
@WebSocketGateway({ cors: { origin: '*' } })
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  handleConnection(client: Socket) { console.log(`Connected: ${client.id}`); }
  handleDisconnect(client: Socket) { console.log(`Disconnected: ${client.id}`); }

  @SubscribeMessage('message')
  handleMessage(client: Socket, payload: any): WsResponse<any> {
    return { event: 'message', data: payload };
  }

  // Broadcast
  sendToAll(event: string, data: any) {
    this.server.emit(event, data);
  }
}
```

---

## 15. Microservices

```typescript
// main.ts — Hybrid App (HTTP + Microservice)
const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
  transport: Transport.TCP,
  options: { port: 3001 },
});

// Handler
@MessagePattern('get_user')
getUser(@Payload() data: { id: number }) {
  return this.usersService.findOne(data.id);
}

// Client
@Client({ transport: Transport.TCP, options: { port: 3001 } })
client: ClientProxy;

this.client.send('get_user', { id: 1 })
```

Transports: TCP, Redis, MQTT, NATS, RabbitMQ, Kafka, gRPC.

---

## 16. OpenAPI / Swagger

```bash
npm i @nestjs/swagger
```

```typescript
// main.ts
const config = new DocumentBuilder()
  .setTitle('API')
  .setVersion('1.0')
  .addBearerAuth()
  .build();
const doc = SwaggerModule.createDocument(app, config);
SwaggerModule.setup('api-docs', app, doc);

// DTO
export class CreateUserDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional()
  @IsOptional()
  name?: string;
}
```

---

## 17. Testing

```typescript
// Unit Test
describe('UsersService', () => {
  let service: UsersService;
  let repo: jest.Mocked<Repository<User>>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: { findOne: jest.fn() } },
      ],
    }).compile();

    service = module.get(UsersService);
    repo = module.get(getRepositoryToken(User));
  });

  it('should find a user', async () => {
    repo.findOne.mockResolvedValue({ id: 1, email: 'test@test.com' } as User);
    const user = await service.findOne(1);
    expect(user.email).toBe('test@test.com');
  });
});

// E2E Test
describe('Users (e2e)', () => {
  let app: INestApplication;
  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  it('GET /users', () => request(app.getHttpServer()).get('/users').expect(200));
});
```

---

## 18. Performance — Fastify

```typescript
// main.ts
const app = await NestFactory.create<NestFastifyApplication>(
  AppModule,
  new FastifyAdapter({ logger: true }),
);
await app.listen(3000, '0.0.0.0');
```

---

## 19. Cấu Trúc Thư Mục Chuẩn

```
src/
├── main.ts                    # Bootstrap, global pipes/filters/interceptors
├── app.module.ts              # Root module
├── common/
│   ├── decorators/            # @CurrentUser(), @Roles(), v.v.
│   ├── filters/               # GlobalExceptionFilter
│   ├── guards/                # JwtAuthGuard, RolesGuard
│   ├── interceptors/          # TransformInterceptor, LoggingInterceptor
│   ├── pipes/                 # Custom pipes
│   └── utils/                 # Helper functions
├── config/
│   └── database.config.ts    # DB config factory
└── modules/
    └── users/
        ├── dto/
        │   ├── create-user.dto.ts
        │   └── update-user.dto.ts
        ├── entities/
        │   └── user.entity.ts
        ├── users.controller.ts
        ├── users.module.ts
        ├── users.service.ts
        └── users.service.spec.ts
```

---

## 20. Best Practices Checklist

| # | Rule |
|---|------|
| 1 | **Controller chỉ làm routing** — logic vào Service |
| 2 | **DTO = Class** (không dùng interface) + class-validator |
| 3 | **Global ValidationPipe** với `whitelist: true, transform: true` |
| 4 | **ConfigService** thay vì `process.env` rải rác |
| 5 | **Không dùng `synchronize: true` trong production** |
| 6 | **Luôn dùng `@Exclude()`** cho fields nhạy cảm trong entities |
| 7 | **Tránh circular dependency** — dùng `forwardRef()` nếu bắt buộc |
| 8 | **Logger của NestJS** thay vì `console.log` |
| 9 | **Bật shutdown hooks** (`app.enableShutdownHooks()`) |
| 10 | **Viết unit test cho mỗi Service**, e2e test cho critical paths |
| 11 | **Swagger docs** cho mọi endpoint public |
| 12 | **Rate limiting** cho API public (`@nestjs/throttler`) |

---

## 21. Các Lỗi Thường Gặp

- **Circular dependency**: Dùng `forwardRef(() => OtherModule)` trong imports + inject.
- **Can't resolve dependencies**: Kiểm tra provider đã được khai báo/import chưa.
- **REQUEST scope bubble**: Nếu 1 provider dùng REQUEST scope, toàn bộ chuỗi inject phải REQUEST scope.
- **Entity not found**: Đảm bảo `TypeOrmModule.forFeature([Entity])` được import đúng module.
- **Interceptor không chạy**: Kiểm tra đăng ký Global vs per-route, thứ tự trong `useGlobalInterceptors`.
#![no_std]

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, symbol_short, token, Address, Env, String,
};

const BUMP_THRESHOLD: u32 = 50_000;
const BUMP_AMOUNT: u32 = 100_000;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum WaruError {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    InvalidAmount = 3,
    InsufficientVaultBalance = 4,
    MilestoneNotFound = 5,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum DataKey {
    Admin,
    Token,
    TotalLiters,
    TotalPaid,
    MilestoneCount,
    Milestone(u64),
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MilestoneRecord {
    pub id: u64,
    pub farmer: Address,
    pub plot_id: String,
    pub liters_saved: u64,
    pub payout_amount: i128,
    pub evidence_hash: String,
    pub timestamp: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct VaultStats {
    pub admin: Address,
    pub token: Address,
    pub vault_balance: i128,
    pub total_liters_saved: u64,
    pub total_paid: i128,
    pub milestone_count: u64,
}

#[contract]
pub struct WaruVault;

#[contractimpl]
impl WaruVault {
    
    pub fn initialize(env: Env, admin: Address, token: Address) -> Result<(), WaruError> {
        if env.storage().instance().has(&DataKey::Admin) {
            return Err(WaruError::AlreadyInitialized);
        }

        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Token, &token);
        env.storage().instance().set(&DataKey::TotalLiters, &0u64);
        env.storage().instance().set(&DataKey::TotalPaid, &0i128);
        env.storage().instance().set(&DataKey::MilestoneCount, &0u64);
        env.storage()
            .instance()
            .extend_ttl(BUMP_THRESHOLD, BUMP_AMOUNT);

        Ok(())
    }

    
    pub fn fund_vault(env: Env, sponsor: Address, amount: i128) -> Result<i128, WaruError> {
        let token_addr: Address = env
            .storage()
            .instance()
            .get(&DataKey::Token)
            .ok_or(WaruError::NotInitialized)?;

        if amount <= 0 {
            return Err(WaruError::InvalidAmount);
        }

        sponsor.require_auth();

        let token_client = token::Client::new(&env, &token_addr);
        let contract_addr = env.current_contract_address();

        token_client.transfer(&sponsor, &contract_addr, &amount);
        let new_balance = token_client.balance(&contract_addr);

        env.storage()
            .instance()
            .extend_ttl(BUMP_THRESHOLD, BUMP_AMOUNT);

        env.events()
            .publish((symbol_short!("fund"), sponsor), amount);

        Ok(new_balance)
    }

    
    pub fn record_and_payout(
        env: Env,
        farmer: Address,
        plot_id: String,
        liters_saved: u64,
        payout_amount: i128,
        evidence_hash: String,
    ) -> Result<u64, WaruError> {
        let admin: Address = env
            .storage()
            .instance()
            .get(&DataKey::Admin)
            .ok_or(WaruError::NotInitialized)?;

        admin.require_auth();

        if liters_saved == 0 || payout_amount <= 0 {
            return Err(WaruError::InvalidAmount);
        }

        let token_addr: Address = env
            .storage()
            .instance()
            .get(&DataKey::Token)
            .ok_or(WaruError::NotInitialized)?;

        let token_client = token::Client::new(&env, &token_addr);
        let contract_addr = env.current_contract_address();

        if token_client.balance(&contract_addr) < payout_amount {
            return Err(WaruError::InsufficientVaultBalance);
        }

        token_client.transfer(&contract_addr, &farmer, &payout_amount);

        let count: u64 = env
            .storage()
            .instance()
            .get(&DataKey::MilestoneCount)
            .unwrap_or(0);
        let new_id = count + 1;

        let total_liters: u64 = env
            .storage()
            .instance()
            .get(&DataKey::TotalLiters)
            .unwrap_or(0);
        let total_paid: i128 = env
            .storage()
            .instance()
            .get(&DataKey::TotalPaid)
            .unwrap_or(0);

        env.storage()
            .instance()
            .set(&DataKey::MilestoneCount, &new_id);
        env.storage()
            .instance()
            .set(&DataKey::TotalLiters, &(total_liters + liters_saved));
        env.storage()
            .instance()
            .set(&DataKey::TotalPaid, &(total_paid + payout_amount));
        env.storage()
            .instance()
            .extend_ttl(BUMP_THRESHOLD, BUMP_AMOUNT);

        let record = MilestoneRecord {
            id: new_id,
            farmer: farmer.clone(),
            plot_id: plot_id.clone(),
            liters_saved,
            payout_amount,
            evidence_hash,
            timestamp: env.ledger().timestamp(),
        };

        let key = DataKey::Milestone(new_id);
        env.storage().persistent().set(&key, &record);
        env.storage()
            .persistent()
            .extend_ttl(&key, BUMP_THRESHOLD, BUMP_AMOUNT);

        env.events().publish(
            (symbol_short!("payout"), farmer),
            (new_id, plot_id, liters_saved, payout_amount),
        );

        Ok(new_id)
    }

    pub fn get_stats(env: Env) -> Result<VaultStats, WaruError> {
        let admin: Address = env
            .storage()
            .instance()
            .get(&DataKey::Admin)
            .ok_or(WaruError::NotInitialized)?;
        let token_addr: Address = env
            .storage()
            .instance()
            .get(&DataKey::Token)
            .ok_or(WaruError::NotInitialized)?;

        let token_client = token::Client::new(&env, &token_addr);
        let vault_balance = token_client.balance(&env.current_contract_address());

        Ok(VaultStats {
            admin,
            token: token_addr,
            vault_balance,
            total_liters_saved: env
                .storage()
                .instance()
                .get(&DataKey::TotalLiters)
                .unwrap_or(0),
            total_paid: env
                .storage()
                .instance()
                .get(&DataKey::TotalPaid)
                .unwrap_or(0),
            milestone_count: env
                .storage()
                .instance()
                .get(&DataKey::MilestoneCount)
                .unwrap_or(0),
        })
    }

    pub fn get_milestone(env: Env, id: u64) -> Result<MilestoneRecord, WaruError> {
        env.storage()
            .persistent()
            .get(&DataKey::Milestone(id))
            .ok_or(WaruError::MilestoneNotFound)
    }

    pub fn get_vault_balance(env: Env) -> Result<i128, WaruError> {
        let token_addr: Address = env
            .storage()
            .instance()
            .get(&DataKey::Token)
            .ok_or(WaruError::NotInitialized)?;

        let token_client = token::Client::new(&env, &token_addr);
        Ok(token_client.balance(&env.current_contract_address()))
    }
}

#[cfg(test)]
mod test;